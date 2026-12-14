#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// ChainLearner — discovers command workflows from causal graph structure
//
// Enhanced from v7.0:
//  - Episode-based chain discovery (finds actual sequences from pattern memory)
//  - Confidence scoring based on observation count per step
//  - Workflow suggestion (best chains sorted by success rate)
//  - Top-N retrieval for planner reordering
// -------------------------------------------------------------------
class ChainLearner {
public:
  ChainLearner(CausalModel &model, PatternMemory *memory = nullptr);

  struct DiscoveredChain {
    std::string id;
    std::string description;
    std::vector<std::string> steps;
    std::string type; // "sequential", "parallel", "pipeline"
    double confidence = 0.5;
    int observation_count = 0;
  };

  // Discover sequential command chains from graph structure
  std::vector<std::string> discover_sequential_chains();

  // Discover parallel command alternatives from graph
  std::vector<std::string> discover_parallel_alternatives();

  // Discover pipeline patterns from graph
  std::vector<std::string> discover_pipeline_patterns();

  // Mine chains from recent episode co-occurrence
  void mine_from_episodes();

  // Discover all at once
  void discover_all();

  // Store discovered chains as concept nodes in causal graph
  void store_chains_in_graph();

  // Get all chains
  const std::vector<DiscoveredChain> &chains() const { return chains_; }

  // Get the top N best chains sorted by confidence
  std::vector<DiscoveredChain> best_chains(size_t n = 5) const;

  // Suggest commands that often appear together in chains
  std::vector<std::string>
  suggest_related_commands(const std::string &cmd) const;

  struct Stats {
    int sequential_chains = 0;
    int parallel_alternatives = 0;
    int pipeline_patterns = 0;
    int episodic_chains = 0;
  };
  const Stats &stats() const { return stats_; }

private:
  CausalModel &model_;
  PatternMemory *memory_;
  std::vector<DiscoveredChain> chains_;
  Stats stats_;

  bool all_verified(const std::vector<std::string> &cmds,
                    double min_prob = 0.5);
};

} // namespace neaigon