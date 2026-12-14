#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/goal_decomposer.hpp"
#include <gtest/gtest.h>

namespace neaigon {
namespace {

TEST(GoalDecomposerTest, DecomposeUrlShortener) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("build a URL shortener");
  ASSERT_NE(root, nullptr);
  EXPECT_EQ(root->children.size(), 7); // 7 sub-goals
  // URL shortener pattern: first sub-goal should be db_schema
  EXPECT_TRUE(root->children[0]->id.find("db") != std::string::npos);
}

TEST(GoalDecomposerTest, DecomposeCLITool) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("build a CLI tool for counting words");
  ASSERT_NE(root, nullptr);
  EXPECT_EQ(root->children.size(), 5); // 5 sub-goals
}

TEST(GoalDecomposerTest, DecomposeWebApp) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("create a web application for task tracking");
  ASSERT_NE(root, nullptr);
  EXPECT_EQ(root->children.size(), 6); // 6 sub-goals
}

TEST(GoalDecomposerTest, DecomposeUnknownGoal) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("do something completely random");
  ASSERT_NE(root, nullptr);
  // Unknown goal should still produce a single-step plan
  EXPECT_EQ(root->children.size(), 1);
}

TEST(GoalDecomposerTest, NextActionableBasic) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("build a CLI tool");
  ASSERT_NE(root, nullptr);

  // All nodes start PENDING, so the first leaf should be actionable
  auto next = gd.next_actionable(root);
  ASSERT_NE(next, nullptr);
  EXPECT_EQ(next->status, GoalStatus::PENDING);
}

TEST(GoalDecomposerTest, MarkCompleted) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto root = gd.decompose("build a CLI tool");
  ASSERT_NE(root, nullptr);

  auto next = gd.next_actionable(root);
  ASSERT_NE(next, nullptr);

  gd.mark_completed(next->id, true);
  EXPECT_EQ(next->status, GoalStatus::VERIFIED);
  EXPECT_GT(next->confidence, 0.5);
}

TEST(GoalDecomposerTest, ListPatterns) {
  CausalModel model;
  PatternMemory mem(":memory:");
  GoalDecomposer gd(model, mem);

  auto patterns = gd.list_patterns();
  EXPECT_EQ(patterns.size(), 5); // 5 built-in patterns
  for (const auto &p : patterns) {
    EXPECT_TRUE(p.find('[') != std::string::npos);
    EXPECT_TRUE(p.find(']') != std::string::npos);
  }
}

TEST(GoalDecomposerTest, GoalNodeJsonRoundtrip) {
  GoalNode node;
  node.id = "test_node";
  node.description = "test description";
  node.status = GoalStatus::IN_PROGRESS;
  node.confidence = 0.75;
  node.action_command = "test_cmd";
  node.evidence = {"evidence1", "evidence2"};

  auto child = std::make_shared<GoalNode>();
  child->id = "child_node";
  child->description = "child description";
  node.children.push_back(child);

  json j = node.to_json();
  GoalNode restored = GoalNode::from_json(j);

  EXPECT_EQ(restored.id, node.id);
  EXPECT_EQ(restored.description, node.description);
  EXPECT_EQ(restored.status, node.status);
  EXPECT_EQ(restored.confidence, node.confidence);
  EXPECT_EQ(restored.action_command, node.action_command);
  EXPECT_EQ(restored.evidence.size(), node.evidence.size());
  ASSERT_EQ(restored.children.size(), node.children.size());
  EXPECT_EQ(restored.children[0]->id, child->id);
}

} // namespace
} // namespace neaigon