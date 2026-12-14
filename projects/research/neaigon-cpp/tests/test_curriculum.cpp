#include "knowledge/causal_graph.hpp"
#include "learning/curriculum.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(CurriculumTest, DefaultSkills) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto stats = curr.get_stats();
  EXPECT_EQ(stats.total_skills, 57);
  EXPECT_EQ(stats.mastered_skills, 0);
}

TEST(CurriculumTest, DifficultyTiers) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  int level = curr.current_difficulty_level();
  EXPECT_GE(level, 1);
  EXPECT_LE(level, 5);
}

TEST(CurriculumTest, SuggestExplorationTargets) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto targets = curr.suggest_exploration_targets(5);
  EXPECT_FALSE(targets.empty());
  EXPECT_LE(targets.size(), 5);
}

TEST(CurriculumTest, NextSkillToLearn) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  std::string next = curr.next_skill_to_learn();
  EXPECT_FALSE(next.empty());
}

TEST(CurriculumTest, MarkMastered) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto targets = curr.suggest_exploration_targets(10);
  if (!targets.empty()) {
    curr.mark_mastered(targets[0]);
    EXPECT_TRUE(curr.is_mastered(targets[0]));
  }
}

TEST(CurriculumTest, PrerequisiteChain) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto targets = curr.suggest_exploration_targets(50);
  if (targets.size() >= 2) {
    EXPECT_FALSE(targets[0].empty());
    EXPECT_FALSE(targets[1].empty());
  }
}

TEST(CurriculumTest, LearningVelocity) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  double vel = curr.learning_velocity();
  EXPECT_GE(vel, 0.0);
}

TEST(CurriculumTest, PrioritizeUnmastered) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto prioritized = curr.prioritize_unmastered();
  EXPECT_FALSE(prioritized.empty());
}

TEST(CurriculumTest, RefreshFromGraph) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("cat", NodeType::COMMAND, "read");

  Curriculum curr(model);
  curr.init_default_curriculum();
  EXPECT_NO_THROW(curr.refresh_from_graph());
}

TEST(CurriculumTest, DiscoverFromGraph) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("cat", NodeType::COMMAND, "read");

  Curriculum curr(model);
  curr.init_default_curriculum();
  EXPECT_NO_THROW(curr.discover_from_graph());
}

TEST(CurriculumTest, LockUnlock) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto targets = curr.suggest_exploration_targets(10);
  if (!targets.empty()) {
    EXPECT_FALSE(curr.is_mastered(targets[0]));
  }
}

TEST(CurriculumTest, ExplorationValue) {
  CausalModel model;
  Curriculum curr(model);
  curr.init_default_curriculum();

  auto targets = curr.suggest_exploration_targets(10);
  for (const auto &t : targets) {
    EXPECT_FALSE(t.empty());
  }
}