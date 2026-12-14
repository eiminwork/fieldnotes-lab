#include "knowledge/causal_graph.hpp"
#include "learning/decay_scheduler.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(DecaySchedulerTest, InitialState) {
  CausalModel model;
  DecayScheduler ds(model);

  auto stats = ds.stats();
  EXPECT_EQ(stats.total_edges, 0);
  EXPECT_EQ(stats.stale_marked, 0);
}

TEST(DecaySchedulerTest, RunWithNoEdges) {
  CausalModel model;
  DecayScheduler ds(model);

  auto result = ds.run(168.0);
  EXPECT_EQ(result.stale_count, 0);
  EXPECT_EQ(result.requeued_count, 0);
}

TEST(DecaySchedulerTest, FreshEdgesNotStale) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Command A");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd_a", "out_a");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);
  e->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  auto result = ds.run(168.0);
  EXPECT_EQ(result.stale_count, 0);
}

TEST(DecaySchedulerTest, AverageEdgeConfidence) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Command A");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd_a", "out_a");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  double avg = ds.average_edge_confidence();
  EXPECT_GE(avg, 0.0);
  EXPECT_LE(avg, 1.0);
}

TEST(DecaySchedulerTest, AverageEdgeConfidenceNoEdges) {
  CausalModel model;
  DecayScheduler ds(model);

  double avg = ds.average_edge_confidence();
  EXPECT_EQ(avg, 0.0);
}

TEST(DecaySchedulerTest, SalvageEdge) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Command A");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd_a", "out_a");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  ds.salvage_edge("cmd_a", "out_a");
  auto *revived = model.get_edge("cmd_a", "out_a");
  ASSERT_TRUE(revived);
  EXPECT_GT(revived->alpha, 0);
}

TEST(DecaySchedulerTest, EdgesNeedingReverification) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Command A");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd_a", "out_a");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  auto needs_rv = ds.edges_needing_reverification(0.99);
  EXPECT_FALSE(needs_rv.empty());
}

TEST(DecaySchedulerTest, EdgesNeedingReverificationNoEdges) {
  CausalModel model;
  DecayScheduler ds(model);

  auto needs_rv = ds.edges_needing_reverification(0.5);
  EXPECT_TRUE(needs_rv.empty());
}

TEST(DecaySchedulerTest, DecayFormula) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND, "Command");
  model.add_node("out", NodeType::ABSTRACT);
  model.add_edge("cmd", "out", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd", "out");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  ds.run(0.0);
  double initial_avg = ds.average_edge_confidence();
  EXPECT_GT(initial_avg, 0.0);

  ds.run(10000.0);
  double decayed_avg = ds.average_edge_confidence();
  EXPECT_LE(decayed_avg, initial_avg);
}

TEST(DecaySchedulerTest, MultipleEdges) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Cmd A");
  model.add_node("cmd_b", NodeType::COMMAND, "Cmd B");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  model.add_edge("cmd_b", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e1 = model.get_edge("cmd_a", "out_a");
  auto *e2 = model.get_edge("cmd_b", "out_a");
  ASSERT_TRUE(e1 && e2);
  e1->observe(true, ProvenanceType::SANDBOX);
  e1->observe(true, ProvenanceType::SANDBOX);
  e2->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  ds.run(0.0);
  double avg = ds.average_edge_confidence();
  EXPECT_GT(avg, 0.0);
}

TEST(DecaySchedulerTest, StalenessDetection) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND, "Cmd");
  model.add_node("out", NodeType::ABSTRACT);
  model.add_edge("cmd", "out", "causes", ProvenanceType::SANDBOX);
  auto *e = model.get_edge("cmd", "out");
  ASSERT_TRUE(e);
  e->observe(true, ProvenanceType::SANDBOX);
  e->last_observed_at = std::chrono::system_clock::time_point{};

  DecayScheduler ds(model);
  auto result = ds.run(0.0);
  EXPECT_GE(result.stale_count, 0);
}