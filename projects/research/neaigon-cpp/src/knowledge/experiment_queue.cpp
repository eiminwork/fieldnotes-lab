#include "experiment_queue.hpp"
#include <spdlog/spdlog.h>

namespace neaigon {

void ExperimentQueue::enqueue(Experiment exp) {
  std::lock_guard<std::mutex> lock(mutex_);
  // Don't add duplicates
  for (const auto &e : queue_) {
    if (e.id == exp.id)
      return;
  }
  queue_.push_back(std::move(exp));
  total_enqueued_++;
}

Experiment *ExperimentQueue::next_experiment() {
  std::lock_guard<std::mutex> lock(mutex_);
  // Find the highest-priority uncompleted experiment
  Experiment *best = nullptr;
  int best_priority = -1;

  for (auto &exp : queue_) {
    if (!exp.completed && exp.priority > best_priority) {
      best_priority = exp.priority;
      best = &exp;
    }
  }
  return best;
}

void ExperimentQueue::mark_completed(const std::string &id, bool verified) {
  std::lock_guard<std::mutex> lock(mutex_);
  for (auto &exp : queue_) {
    if (exp.id == id) {
      exp.completed = true;
      exp.verified = verified;
      spdlog::debug("Experiment '{}' completed: verified={}", id, verified);
      return;
    }
  }
}

bool ExperimentQueue::has_pending() const {
  std::lock_guard<std::mutex> lock(mutex_);
  for (const auto &exp : queue_) {
    if (!exp.completed)
      return true;
  }
  return false;
}

size_t ExperimentQueue::pending_count() const {
  std::lock_guard<std::mutex> lock(mutex_);
  size_t count = 0;
  for (const auto &exp : queue_) {
    if (!exp.completed)
      count++;
  }
  return count;
}

size_t ExperimentQueue::total_count() const {
  std::lock_guard<std::mutex> lock(mutex_);
  return total_enqueued_;
}

void ExperimentQueue::clear() {
  std::lock_guard<std::mutex> lock(mutex_);
  queue_.clear();
  total_enqueued_ = 0;
}

} // namespace neaigon