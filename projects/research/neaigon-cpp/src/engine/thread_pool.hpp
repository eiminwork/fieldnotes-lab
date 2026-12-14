#pragma once

#include <atomic>
#include <condition_variable>
#include <functional>
#include <future>
#include <memory>
#include <mutex>
#include <queue>
#include <thread>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// ThreadPool — work-stealing thread pool for parallel experiment
// execution and multi-language learning.
// Automatically uses std::thread::hardware_concurrency().
// -------------------------------------------------------------------
class ThreadPool {
public:
  explicit ThreadPool(size_t num_threads = 0);
  ~ThreadPool();

  // Submit a task that returns void (fire-and-forget)
  std::future<void> submit(std::function<void()> task);

  // Submit a task that returns a value
  template <typename F, typename R = std::invoke_result_t<F>>
  std::future<R> submit_result(F &&task) {
    auto packaged =
        std::make_shared<std::packaged_task<R()>>(std::forward<F>(task));
    std::future<R> result = packaged->get_future();
    {
      std::lock_guard<std::mutex> lock(queue_mutex_);
      if (stopped_)
        throw std::runtime_error("ThreadPool: submitted to stopped pool");
      tasks_.emplace([packaged]() { (*packaged)(); });
    }
    cv_.notify_one();
    return result;
  }

  size_t worker_count() const { return workers_.size(); }
  size_t pending() const;

  // Wait until all queued tasks complete
  void wait_all();
  void stop();

  // Max parallelism — useful for batching decisions
  static size_t max_parallelism() {
    return std::thread::hardware_concurrency();
  }

private:
  void worker_loop();

  std::vector<std::thread> workers_;
  std::queue<std::function<void()>> tasks_;
  mutable std::mutex queue_mutex_;
  std::condition_variable cv_;
  std::atomic<bool> stopped_{false};
  std::atomic<size_t> active_tasks_{0};
};

} // namespace neaigon