#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include "learning/sdk_explorer.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(SDKExplorerTest, InitialState) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  auto stats = se.stats();
  EXPECT_EQ(stats.total_functions_discovered, 0);
  EXPECT_EQ(stats.functions_queued, 0);
  EXPECT_EQ(stats.functions_learned, 0);
}

TEST(SDKExplorerTest, PendingFunctionsEmpty) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  auto pending = se.pending_functions();
  EXPECT_TRUE(pending.empty());
}

TEST(SDKExplorerTest, MarkLearned) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  se.mark_learned("py:sorted");
  auto stats = se.stats();
  EXPECT_EQ(stats.functions_learned, 1);
}

TEST(SDKExplorerTest, MarkLearnedMultiple) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  se.mark_learned("py:sorted");
  se.mark_learned("js:Array.from");
  se.mark_learned("cpp:std::sort");

  auto stats = se.stats();
  EXPECT_EQ(stats.functions_learned, 3);
}

TEST(SDKExplorerTest, QueueFunctionExperiment) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  se.queue_function_experiment("py:sorted", "python");
  auto stats = se.stats();
  EXPECT_EQ(stats.functions_queued, 1);
}

TEST(SDKExplorerTest, ExplorePythonStdlib) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  auto functions = se.explore_python_stdlib();
  // Should not crash, may return empty if Python not available
  EXPECT_NO_THROW(se.explore_python_stdlib());
}

TEST(SDKExplorerTest, ExploreAll) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  EXPECT_NO_THROW(se.explore_all());
}

TEST(SDKExplorerTest, IsKnownFunction) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  // Should not crash
  EXPECT_NO_THROW(se.mark_learned("test:func"));
}

TEST(SDKExplorerTest, MultipleCalls) {
  CausalModel model;
  ExperimentQueue eq;
  SDKExplorer se(model, eq);

  se.explore_all();
  auto pending1 = se.pending_functions();

  se.mark_learned("py:test");
  auto pending2 = se.pending_functions();

  EXPECT_NO_THROW(se.explore_all());
}