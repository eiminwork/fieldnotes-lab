#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// DecayEvent — a single decay event recorded for an edge
// -------------------------------------------------------------------
struct DecayEvent {
  std::string edge_key; // "from->to"
  double pre_confidence;
  double post_confidence;
  double elapsed_hours;
  std::string decayed_at; // ISO-8601 timestamp
};

// -------------------------------------------------------------------
// DecayScheduler — Phase 3: periodically applies confidence decay
// to edges that haven't been re-verified recently (7-day half-life).
// Stale edges are downgraded so the planner re-prioritizes them.
//
// Enhanced from v7.0: now tracks per-edge decay history, computes
// average edge confidence, identifies edges needing re-verification,
// and supports edge salvage (boosting confidence on re-observations).
// -------------------------------------------------------------------
class DecayScheduler {
public:
  DecayScheduler(CausalModel &model, ExperimentQueue *exp_queue = nullptr);

  // Run one decay cycle — check all edges, apply decay where needed.
  // Returns both stale count and re-queued count.
  struct RunResult {
    size_t stale_count = 0;
    size_t requeued_count = 0;
  };
  RunResult run(double half_life_hours = 168.0);

  // Compute the average confidence across all edges in the graph.
  double average_edge_confidence() const;

  // Return list of "from:to" edge keys that need re-verification
  // (confidence below min_confidence or stale).
  std::vector<std::string>
  edges_needing_reverification(double min_confidence = 0.5) const;

  // Boost a specific edge after re-observation (salvage from decay).
  void salvage_edge(const std::string &from, const std::string &to);

  // Per-edge decay history for trend analysis.
  const std::unordered_map<std::string, std::vector<DecayEvent>> &
  decay_history() const;

  struct Stats {
    size_t total_edges;
    size_t stale_marked;
    size_t decayed;
    double avg_confidence = 0.0;
  };
  Stats stats() const { return last_stats_; }

private:
  CausalModel &model_;
  ExperimentQueue *exp_queue_;
  Stats last_stats_{};
  std::unordered_map<std::string, std::vector<DecayEvent>> decay_history_;
};

} // namespace neaigon