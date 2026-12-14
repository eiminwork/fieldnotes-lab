#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <memory>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// GoalNode — a single node in a goal decomposition tree.
// -------------------------------------------------------------------
enum class GoalStatus { PENDING, IN_PROGRESS, VERIFIED, FAILED, BLOCKED };

struct GoalNode {
  std::string id;
  std::string description;
  GoalStatus status = GoalStatus::PENDING;
  double confidence = 0.0;

  // Sub-goals
  std::vector<std::shared_ptr<GoalNode>> children;

  // Evidence from causal graph
  std::vector<std::string> evidence;

  // The action that satisfies this goal (found via causal graph)
  std::string action_command;
  std::vector<std::string> action_args;

  json to_json() const;
  static GoalNode from_json(const json &j);
};

// -------------------------------------------------------------------
// LearnedGoalPattern — a decomposition pattern mined from episode
// sequences in pattern memory.
// -------------------------------------------------------------------
struct LearnedGoalPattern {
  std::string root_intent;  // The original goal text
  std::string root_concept; // Normalized concept key (e.g., "url_shortener")
  std::string description;  // Human-readable description
  std::vector<std::pair<std::string, std::string>> sub_goals; // {id, desc}
  double confidence = 0.5; // How reliable this pattern is
  int times_used = 0;    // How many times this pattern was successfully applied
  bool verified = false; // Was the pattern verified by completion?
};

// -------------------------------------------------------------------
// GoalDecomposer — takes high-level goals and breaks them into
// sub-goal trees. Learns decomposition patterns from past episodes
// stored in pattern memory.
// -------------------------------------------------------------------
class GoalDecomposer {
public:
  GoalDecomposer(CausalModel &model, PatternMemory &memory);

  // Decompose a goal into a plan tree
  std::shared_ptr<GoalNode> decompose(const std::string &goal_description);

  // Decompose from an Intent
  std::shared_ptr<GoalNode> decompose_intent(const Intent &intent);

  // Get next actionable leaf node (deepest PENDING)
  std::shared_ptr<GoalNode>
  next_actionable(const std::shared_ptr<GoalNode> &root);

  // Mark a goal node completed/failed and cascade status
  void mark_completed(const std::string &node_id, bool success);
  void mark_failed(const std::string &node_id, const std::string &reason);

  // Serialize entire goal tree
  json to_json(const std::shared_ptr<GoalNode> &root) const;
  std::shared_ptr<GoalNode> from_json(const json &j);

  // === Phase 1: Learned decomposition patterns ===

  // Mine decomposition patterns from pattern memory episodes
  // Queries all episodes with context="goal_completion" and clusters
  // them by TF-IDF similarity of their descriptions.
  void learn_pattern_from_episodes();

  // Get known goal patterns (both learned and seeded)
  std::vector<std::string> list_patterns() const;

  // Get all learned patterns
  const std::vector<LearnedGoalPattern> &learned_patterns() const {
    return learned_patterns_;
  }

  // Seed a known pattern (for initial bootstrapping)
  void seed_pattern(
      const std::string &root_concept, const std::string &description,
      const std::vector<std::pair<std::string, std::string>> &sub_goals);

  // Stats
  struct DecomposerStats {
    int total_decompositions = 0;
    int pattern_matches = 0;
    int single_step_fallbacks = 0;
    int learned_patterns = 0;
    int seeded_patterns = 0;
    double match_rate = 0.0;
  };
  const DecomposerStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;

  // Track cycles for deferred learning
  int cycle_counter_ = 0;

  // All nodes (for lookup by ID)
  std::unordered_map<std::string, std::weak_ptr<GoalNode>> all_nodes_;

  // Learned patterns (mined from episodes)
  std::vector<LearnedGoalPattern> learned_patterns_;

  // Seeded patterns (minimal bootstrap set)
  std::unordered_map<std::string, LearnedGoalPattern> seeded_patterns_;

  DecomposerStats stats_;

  std::shared_ptr<GoalNode> make_node(const std::string &id,
                                      const std::string &description);
  void register_node(const std::shared_ptr<GoalNode> &node);

  // Find the best matching pattern for a goal description
  // First checks seeded patterns, then learned patterns
  const LearnedGoalPattern *
  find_best_pattern(const std::string &goal_description) const;

  // Normalize a goal description to a concept key
  std::string normalize_concept(const std::string &description) const;

  // Compute TF-IDF-like word overlap similarity between two strings
  double word_similarity(const std::string &a, const std::string &b) const;

  // Store a decomposition as a CONCEPT node in the causal graph
  void store_pattern_in_graph(const LearnedGoalPattern &pattern);

  // Search causal graph for commands related to a concept
  std::vector<std::string>
  find_commands_for_concept(const std::string &concept_key);
};

} // namespace neaigon