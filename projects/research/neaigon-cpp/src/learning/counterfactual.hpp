#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// CounterfactualEngine — Phase 2 (#9): Generates speculative "what if"
// hypotheses by inverting, extending, and composing existing verified
// knowledge. All hypotheses are sandbox-verified before entering the
// causal graph.
// -------------------------------------------------------------------
class CounterfactualEngine {
public:
  CounterfactualEngine(CausalModel &model, ExperimentQueue &exp_queue,
                       class Curriculum *curr = nullptr);

  // Generate inverse operation experiments
  // e.g., "std::sort sorts ascending" → "std::sort with std::greater sorts
  // descending"
  std::vector<Experiment> generate_inverse_experiments();

  // Generate analogical extension experiments
  // e.g., "str.split(sep)" → "str.splitlines()"
  std::vector<Experiment> generate_analogy_experiments();

  // Generate parameter space exploration experiments
  // e.g., "ls -l" → "ls --format=single-column"
  std::vector<Experiment> generate_parameter_experiments();

  // Generate composition experiments
  // e.g., "vec.push_back + vec.pop_back = stack pattern"
  std::vector<Experiment> generate_composition_experiments();

  // Generate all types of counterfactual experiments
  std::vector<Experiment> generate_all();

  // Score each hypothesis by expected information gain
  double information_gain(const Experiment &exp);

  // Queue the best N counterfactual experiments
  void queue_best_experiments(int n = 5);

  // Stats
  struct CounterfactualStats {
    int total_hypotheses = 0;
    int queued_experiments = 0;
    int verified_hypotheses = 0;
  };
  const CounterfactualStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  ExperimentQueue &exp_queue_;
  Curriculum *curr_;
  CounterfactualStats stats_;
  std::vector<Experiment> pending_;

  // Check if a command has enough verified edges to speculate on
  bool has_verified_edges(const std::string &node, double min_prob = 0.6);

  // Find pairs of commands that might be inverses
  std::vector<std::pair<std::string, std::string>> find_inverse_candidates();

  // Find commands with similar option structures
  std::vector<std::pair<std::string, std::string>> find_analogy_candidates();
};

} // namespace neaigon