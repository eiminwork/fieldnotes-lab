#pragma once

#include "knowledge/causal_graph.hpp"
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// Curriculum — Phase 1 (#10): Progressive difficulty curriculum that
// tracks skill mastery, prerequisites, and learning velocity.
// Ensures the engine learns in optimal order.
//
// Enhanced from v7.0:
//  - suggest_exploration_targets() — drives planner exploration
//  - prioritize_unmastered() — returns skills ordered by value
//  - auto-populate from discovered commands in the causal graph
//  - Exploration value scoring (uncertainty × difficulty bonus)
// -------------------------------------------------------------------
class Curriculum {
public:
  Curriculum(CausalModel &model);

  // Skill node definition
  struct SkillNode {
    std::string id;     // "ls", "std::sort", "Vec::push"
    int difficulty = 1; // 1-10
    std::vector<std::string>
        prerequisites;              // skill IDs that must be mastered first
    bool mastered = false;          // alpha > 10 in causal graph
    bool locked = true;             // cannot be learned until prerequisites met
    double exploration_value = 0.0; // uncertainty × difficulty bonus
  };

  // Initialize with the default curriculum
  void init_default_curriculum();

  // Add a custom skill
  void add_skill(const SkillNode &skill);

  // Add skills discovered from the causal graph (auto-populate)
  void discover_from_graph();

  // Get the next skill to learn (highest uncertainty among unlocked skills)
  std::string next_skill_to_learn();

  // Get all unlocked (available) skills
  std::vector<SkillNode> unlocked_skills() const;

  // Get all skills
  const std::vector<SkillNode> &all_skills() const { return skills_; }

  // Check if a skill is mastered
  bool is_mastered(const std::string &skill_id) const;

  // Mark a skill as mastered (called after successful learning)
  void mark_mastered(const std::string &skill_id);

  // Get learning velocity (skills mastered per hour, estimated)
  double learning_velocity() const;

  // Get recommended difficulty level based on current progress
  int current_difficulty_level() const;

  // Update skill status from causal graph
  void refresh_from_graph();

  // === ENHANCED: Drive exploration ===

  // Suggest up to N exploration targets for the planner to prioritize.
  // Uses exploration_value = uncertainty × (1 + difficulty/10).
  std::vector<std::string> suggest_exploration_targets(size_t max_count = 5);

  // Return all unmastered skills ordered by exploration value (descending)
  std::vector<std::string> prioritize_unmastered();

  // Compute exploration value for a single skill (public for counterfactual weighting)
  double compute_exploration_value(const SkillNode &skill) const;

  // Stats
  struct CurriculumStats {
    int total_skills = 0;
    int mastered_skills = 0;
    int available_skills = 0;
    int current_level = 1;
    double avg_exploration_value = 0.0;
  };
  CurriculumStats get_stats() const;

private:
  CausalModel &model_;
  std::vector<SkillNode> skills_;
  std::unordered_map<std::string, size_t> skill_index_; // id -> index
  std::set<std::string> mastered_skills_;

  // Timestamps for learning velocity calculation
  std::vector<std::chrono::system_clock::time_point> mastery_timestamps_;

  // Update the locked/unlocked status of all skills
  void refresh_lock_status();
};

} // namespace neaigon