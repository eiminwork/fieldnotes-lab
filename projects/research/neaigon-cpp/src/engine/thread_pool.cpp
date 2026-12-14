#include "engine/thread_pool.hpp"
#include <spdlog/spdlog.h>

namespace neaigon {

ThreadPool::ThreadPool(size_t num_threads) {
  if (num_threads == 0) {
    num_threads = std::thread::hardware_concurrency();
    if (num_threads == 0)
      num_threads = 4;
  }
  for (size_t i = 0; i < num_threads; ++i) {
    workers_.emplace_back([this]() { worker_loop(); });
  }
  spdlog::info("ThreadPool: started {} worker threads (hw_concurrency: {})",
               num_threads, std::thread::hardware_concurrency());
}

ThreadPool::~ThreadPool() { stop(); }

void ThreadPool::worker_loop() {
  while (true) {
    std::function<void()> task;
    {
      std::unique_lock<std::mutex> lock(queue_mutex_);
      cv_.wait(lock, [this]() { return stopped_ || !tasks_.empty(); });
      if (stopped_ && tasks_.empty())
        return;
      task = std::move(tasks_.front());
      tasks_.pop();
    }
    active_tasks_++;
    try {
      task();
    } catch (const std::exception &e) {
      spdlog::error("ThreadPool: task threw: {}", e.what());
    } catch (...) {
      spdlog::error("ThreadPool: task threw unknown exception");
    }
    active_tasks_--;
    cv_.notify_one();
  }
}

std::future<void> ThreadPool::submit(std::function<void()> task) {
  auto packaged = std::make_shared<std::packaged_task<void()>>(std::move(task));
  std::future<void> result = packaged->get_future();
  {
    std::lock_guard<std::mutex> lock(queue_mutex_);
    if (stopped_)
      throw std::runtime_error("ThreadPool: submitted to stopped pool");
    tasks_.emplace([packaged]() { (*packaged)(); });
  }
  cv_.notify_one();
  return result;
}

size_t ThreadPool::pending() const {
  std::lock_guard<std::mutex> lock(queue_mutex_);
  return tasks_.size();
}

void ThreadPool::wait_all() {
  while (true) {
    {
      std::lock_guard<std::mutex> lock(queue_mutex_);
      if (tasks_.empty() && active_tasks_ == 0)
        break;
    }
    std::this_thread::yield();
  }
}

void ThreadPool::stop() {
  stopped_ = true;
  cv_.notify_all();
  for (auto &worker : workers_) {
    if (worker.joinable())
      worker.join();
  }
}

} // namespace neaigon