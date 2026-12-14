#pragma once

#include "types.hpp"
#include <deque>
#include <functional>
#include <mutex>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// Experiment — a single micro-experiment to verify a claimed option
// -------------------------------------------------------------------
struct Experiment {
  std::string id;          // unique id (e.g., "ls --all vs ls")
  std::string description; // human-readable description

  Action baseline_action; // command without the option (for comparison)
  Action option_action;   // command with the specific option

  std::string expected_effect; // what the documentation claims
  double uncertainty = 1.0;    // how uncertain we are (for prioritization)

  // Priority: higher = run first
  int priority = 0;

  // Whether this experiment has been run
  bool completed = false;
  bool verified = false;

  // Results after execution
  Observation baseline_obs;
  Observation option_obs;
};

// -------------------------------------------------------------------
// ExperimentQueue — manages a queue of pending micro-experiments
// -------------------------------------------------------------------
class ExperimentQueue {
public:
  ExperimentQueue() = default;

  // Add an experiment to the queue
  void enqueue(Experiment exp);

  // Get the highest-priority uncompleted experiment
  Experiment *next_experiment();

  // Mark an experiment as completed
  void mark_completed(const std::string &id, bool verified);

  // Check if there are pending experiments
  bool has_pending() const;

  // Number of pending experiments
  size_t pending_count() const;

  // Total experiments ever queued
  size_t total_count() const;

  // Clear all experiments
  void clear();

private:
  std::deque<Experiment> queue_;
  size_t total_enqueued_ = 0;
  mutable std::mutex mutex_;
};

} // namespace neaigon