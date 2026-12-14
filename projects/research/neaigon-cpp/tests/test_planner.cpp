#include "engine/planner.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

// Test fixture with a clean CausalModel and PatternMemory
class PlannerTest : public ::testing::Test {
protected:
  CausalModel model;
  PatternMemory *memory = nullptr;

  void SetUp() override {
    // Use temporary in-memory database
    memory = new PatternMemory("/tmp/neaigon_test_planner.db");
  }

  void TearDown() override {
    delete memory;
    std::remove("/tmp/neaigon_test_planner.db");
  }
};

TEST_F(PlannerTest, CreatesWithModelAndMemory) {
  Planner planner(model, *memory);
  EXPECT_EQ(planner.known_count(), 0);
}

TEST_F(PlannerTest, BootstrapCommandsArePredefined) {
  auto cmds = Planner::bootstrap_commands();
  EXPECT_GT(cmds.size(), 10); // Should have 20 bootstrap commands
  EXPECT_TRUE(std::find(cmds.begin(), cmds.end(), "ls") != cmds.end());
  EXPECT_TRUE(std::find(cmds.begin(), cmds.end(), "mkdir") != cmds.end());
}

TEST_F(PlannerTest, PlanReturnsActionForKnownCommand) {
  Planner planner(model, *memory);
  Intent intent;
  intent.tool = "ls";
  intent.parameters = {"-la"};

  Action action = planner.plan(intent);
  EXPECT_EQ(action.command, "ls");
  EXPECT_EQ(action.args.size(), 1);
  EXPECT_EQ(action.args[0], "-la");
}

TEST_F(PlannerTest, MarkMissingPreventsFurtherExploration) {
  Planner planner(model, *memory);
  planner.mark_missing("nonexistent_cmd_xyz");
  EXPECT_TRUE(planner.is_missing("nonexistent_cmd_xyz"));
  EXPECT_FALSE(planner.is_missing("ls"));
}

TEST_F(PlannerTest, MarkBrokenPreventsFurtherExploration) {
  Planner planner(model, *memory);
  planner.mark_broken("broken_cmd");
  EXPECT_TRUE(planner.is_broken("broken_cmd"));
}

TEST_F(PlannerTest, SetKnownCommands) {
  Planner planner(model, *memory);
  std::vector<std::string> cmds = {"cmd1", "cmd2", "cmd3"};
  planner.set_known_commands(cmds);
  EXPECT_EQ(planner.known_count(), 3);
  EXPECT_TRUE(planner.is_known("cmd1"));
  EXPECT_TRUE(planner.is_known("cmd2"));
  EXPECT_FALSE(planner.is_known("cmd4"));
}

TEST_F(PlannerTest, SuggestExperimentReturnsActionWhenIdle) {
  Planner planner(model, *memory);
  // With empty model and memory, suggest_experiment should still return
  // an action (either from bootstrap or fallback)
  Action action = planner.suggest_experiment();
  EXPECT_FALSE(action.command.empty());
}

TEST_F(PlannerTest, HelpTriedTracking) {
  Planner planner(model, *memory);
  EXPECT_FALSE(planner.has_tried_help("echo"));
  planner.mark_help_tried("echo");
  EXPECT_TRUE(planner.has_tried_help("echo"));
}

TEST_F(PlannerTest, CommandConfirmedAddsToPriorityQueue) {
  Planner planner(model, *memory);
  planner.mark_command_confirmed("echo");
  EXPECT_TRUE(planner.is_command_confirmed("echo"));
  // It should now be in the priority queue
  Action action = planner.suggest_experiment();
  // After bootstrap is complete, echo should be in priority queue
  EXPECT_FALSE(action.command.empty());
}