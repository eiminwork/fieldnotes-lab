#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <deque>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace neaigon {

// Forward declarations for modules used via pointer
class Curriculum;
class NegativeKnowledge;

// -------------------------------------------------------------------
// Planner — selects actions based on uncertainty (exploration) or
//           user goals (exploitation). Supports option chaining.
// -------------------------------------------------------------------
class Planner {
public:
  Planner(CausalModel &model, PatternMemory &memory);

  Action plan(const Intent &intent);

  // Suggest an autonomous experiment (curiosity-driven)
  Action suggest_experiment();

  // Scan PATH for available commands
  static std::vector<std::string> scan_path();

  // Mark a command as "broken" to avoid infinite retries
  void mark_broken(const std::string &command);
  void mark_missing(const std::string &command); // exit=127
  bool is_broken(const std::string &command) const;
  bool is_missing(const std::string &command) const;

  // Get/set known commands
  void set_known_commands(std::vector<std::string> cmds);
  bool is_known(const std::string &cmd) const;
  size_t known_count() const;

  // Track --help
  bool has_tried_help(const std::string &cmd) const;
  void mark_help_tried(const std::string &cmd);

  // Option chaining
  Action suggest_chain_experiment();

  // Bootstrap: 20 common commands to explore first
  static const std::vector<std::string> &bootstrap_commands();

  // Check if a command has been verified as existing (exit != 127)
  bool is_command_confirmed(const std::string &cmd) const;
  void mark_command_confirmed(const std::string &cmd);

  // Phase 4: reorder priority queue to bias exploration toward specific
  // commands
  void reorder_priority_queue(const std::vector<std::string> &prioritized);

  // === Phase 5: Meta-causal strategy tracking ===
  // Records which strategy was used and whether it succeeded
  struct StrategyRecord {
    int strategy_id;  // 0-7
    std::string name; // "bootstrap", "priority_queue", etc.
    int uses = 0;
    int successes = 0;
    double success_rate() const {
      return uses > 0 ? static_cast<double>(successes) / uses : 0.0;
    }
  };
  const std::vector<StrategyRecord> &strategy_records() const {
    return strategy_records_;
  }
  void record_strategy_outcome(int strategy_id, bool success);

  // === Phase 6: Cost-aware planning ===
  struct CostModel {
    std::unordered_map<std::string, double> expected_cost;
    std::unordered_map<std::string, int> execution_count;
    double cost(const std::string &command) const;
    void observe(const std::string &command, double actual_cost);
  };
  const CostModel &cost_model() const { return cost_model_; }
  void update_cost(const std::string &command, double actual_cost) {
    cost_model_.observe(command, actual_cost);
  }

  // === Phase 5: Curriculum integration ===
  void set_curriculum(class Curriculum *curr) { curriculum_ = curr; }
  class Curriculum *curriculum() const { return curriculum_; }
  void set_negative_knowledge(class NegativeKnowledge *nk) { negative_knowledge_ = nk; }
  class NegativeKnowledge *negative_knowledge() const { return negative_knowledge_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;
  // Meta-causal tracking
  std::vector<StrategyRecord> strategy_records_;
  int last_strategy_used_ = -1;
  std::unordered_set<std::string> known_commands_;
  std::unordered_set<std::string> broken_commands_;
  std::unordered_set<std::string> missing_commands_; // exit=127
  std::unordered_set<std::string> help_tried_;
  std::unordered_set<std::string> confirmed_commands_; // exists on system
  // Priority queue for confirmed commands to explore
  std::deque<std::string> priority_queue_;
  // Track whether priority queue has been populated
  bool priority_queue_built_ = false;

  // Curriculum integration
  class Curriculum *curriculum_ = nullptr;
  class NegativeKnowledge *negative_knowledge_ = nullptr;

  // Cost model
  CostModel cost_model_;
};

} // namespace neaigon