#include "learning/meta_causal_graph.hpp"
#include <gtest/gtest.h>

namespace neaigon {

// ===================================================================
// MetaEdge Tests
// ===================================================================

TEST(MetaCausalGraphTest, MetaEdgeProbability) {
  MetaEdge edge;
  // Default (1,1): p = 0.5
  EXPECT_NEAR(edge.probability(), 0.5, 0.001);

  edge.alpha = 10.0;
  edge.beta = 1.0;
  EXPECT_NEAR(edge.probability(), 10.0 / 11.0, 0.001);
}

TEST(MetaCausalGraphTest, MetaEdgeUncertainty) {
  MetaEdge edge;
  edge.alpha = 1.0;
  edge.beta = 1.0;
  double u = edge.uncertainty();
  EXPECT_GT(u, 0.0);

  // More observations = less uncertainty
  edge.alpha = 10.0;
  edge.beta = 10.0;
  double u2 = edge.uncertainty();
  EXPECT_LT(u2, u);

  // Lots of observations should have very low uncertainty
  edge.alpha = 100.0;
  edge.beta = 100.0;
  double u3 = edge.uncertainty();
  EXPECT_LT(u3, u2);
}

TEST(MetaCausalGraphTest, MetaEdgeObserve) {
  MetaEdge edge;
  EXPECT_NEAR(edge.probability(), 0.5, 0.001);

  // Observe success
  edge.observe(true);
  EXPECT_NEAR(edge.alpha, 2.0, 0.001);
  EXPECT_NEAR(edge.beta, 1.0, 0.001);
  EXPECT_GT(edge.probability(), 0.5);

  // Observe failure
  edge.observe(false);
  EXPECT_NEAR(edge.alpha, 2.0, 0.001);
  EXPECT_NEAR(edge.beta, 2.0, 0.001);
  EXPECT_NEAR(edge.probability(), 0.5, 0.001);
}

TEST(MetaCausalGraphTest, ExpectedInformationGain) {
  MetaEdge edge;
  // Balanced edge should have high info gain
  double gain = edge.expected_information_gain();
  EXPECT_GT(gain, 0.0);

  // Extremely confident edge should have low info gain
  edge.alpha = 1000.0;
  edge.beta = 1.0;
  double gain2 = edge.expected_information_gain();
  EXPECT_LT(gain2, gain);
}

TEST(MetaCausalGraphTest, MetaEdgeJSONRoundTrip) {
  MetaEdge edge;
  edge.antecedent = "test_strategy";
  edge.consequent = "test_outcome";
  edge.relation = "improves";
  edge.alpha = 5.0;
  edge.beta = 2.0;
  edge.supporting_episodes = {"ep1", "ep2", "ep3"};

  json j = edge.to_json();
  auto edge2 = MetaEdge::from_json(j);

  EXPECT_EQ(edge.antecedent, edge2.antecedent);
  EXPECT_EQ(edge.consequent, edge2.consequent);
  EXPECT_EQ(edge.relation, edge2.relation);
  EXPECT_DOUBLE_EQ(edge.alpha, edge2.alpha);
  EXPECT_DOUBLE_EQ(edge.beta, edge2.beta);
  ASSERT_EQ(edge.supporting_episodes.size(), edge2.supporting_episodes.size());
  EXPECT_EQ(edge.supporting_episodes[0], edge2.supporting_episodes[0]);
}

// ===================================================================
// VerificationGap Tests
// ===================================================================

TEST(MetaCausalGraphTest, VerificationGapJSONRoundTrip) {
  VerificationGap gap;
  gap.claim = "This requires 2000MB of RAM";
  gap.command = "rustc";
  gap.sandbox_constraint = "memory_limit=256MB";
  gap.proxy_claim = "Ran with 200MB instead";
  gap.proxy_confidence = 0.85;
  gap.extrapolated_confidence = 0.72;
  gap.recorded_at = "2026-07-15T23:00:00";

  json j = gap.to_json();
  auto gap2 = VerificationGap::from_json(j);

  EXPECT_EQ(gap.claim, gap2.claim);
  EXPECT_EQ(gap.command, gap2.command);
  EXPECT_EQ(gap.sandbox_constraint, gap2.sandbox_constraint);
  EXPECT_EQ(gap.proxy_claim, gap2.proxy_claim);
  EXPECT_DOUBLE_EQ(gap.proxy_confidence, gap2.proxy_confidence);
  EXPECT_DOUBLE_EQ(gap.extrapolated_confidence, gap2.extrapolated_confidence);
  EXPECT_EQ(gap.recorded_at, gap2.recorded_at);
}

// ===================================================================
// MetaCausalGraph Tests
// ===================================================================

TEST(MetaCausalGraphTest, AddAndCheckEdge) {
  MetaCausalGraph mg;
  EXPECT_FALSE(mg.has_edge("strategy_a", "outcome_b"));

  mg.add_edge("strategy_a", "outcome_b", "improves");
  EXPECT_TRUE(mg.has_edge("strategy_a", "outcome_b"));
}

TEST(MetaCausalGraphTest, ObserveStrategy) {
  MetaCausalGraph mg;

  // Observe success
  mg.observe_strategy("test_strategy", "integration_test_passed", true, "ep1");
  auto preds = mg.predict("test_strategy");
  ASSERT_EQ(preds.size(), 1);
  EXPECT_GT(preds[0].second.probability(), 0.5);

  // Observe failure
  mg.observe_strategy("test_strategy", "integration_test_passed", false, "ep2");
  preds = mg.predict("test_strategy");
  ASSERT_EQ(preds.size(), 1);
  // Should be closer to 0.5 now (one success, one failure)
  EXPECT_NEAR(preds[0].second.probability(), 0.5, 0.2);
}

TEST(MetaCausalGraphTest, RecordAndGetGaps) {
  MetaCausalGraph mg;
  EXPECT_EQ(mg.gap_count(), 0);

  VerificationGap gap;
  gap.claim = "Test claim";
  gap.command = "test_cmd";
  gap.proxy_confidence = 0.8;

  mg.record_gap(gap);
  EXPECT_EQ(mg.gap_count(), 1);

  auto gaps = mg.get_gaps_for_command("test_cmd");
  ASSERT_EQ(gaps.size(), 1);
  EXPECT_EQ(gaps[0].claim, "Test claim");

  // Different command should return empty
  auto gaps2 = mg.get_gaps_for_command("nonexistent");
  EXPECT_TRUE(gaps2.empty());
}

TEST(MetaCausalGraphTest, BayesianExtrapolation) {
  MetaCausalGraph mg;

  // No penalty: extrapolation_factor=1.0 -> same confidence
  double result = mg.extrapolate_confidence(0.9, 1.0);
  EXPECT_NEAR(result, 0.9, 0.01);

  // Penalty: factor=1.5 -> lower confidence
  double result2 = mg.extrapolate_confidence(0.9, 1.5);
  EXPECT_LT(result2, 0.9);
  EXPECT_GT(result2, 0.75);

  // Heavy penalty: factor=3.0 -> much lower
  double result3 = mg.extrapolate_confidence(0.9, 3.0);
  EXPECT_LT(result3, 0.8);
  EXPECT_GT(result3, 0.6);
}

TEST(MetaCausalGraphTest, MostUncertainEdge) {
  MetaCausalGraph mg;

  // Empty graph should return default edge with uncertainty = -1
  auto [a, c, edge] = mg.most_uncertain_edge();
  EXPECT_TRUE(a.empty());

  // Add two edges: one with high uncertainty, one with low
  mg.observe_strategy("learned", "outcome_a", true, "ep1");
  mg.observe_strategy("learned", "outcome_a", true, "ep2");

  // Add another edge with 1 observation (higher uncertainty)
  mg.observe_strategy("new_strategy", "outcome_b", false, "ep3");

  auto [a2, c2, edge2] = mg.most_uncertain_edge();
  EXPECT_EQ(a2, "new_strategy");
  EXPECT_EQ(c2, "outcome_b");
}

TEST(MetaCausalGraphTest, SuggestMetaExperiments) {
  MetaCausalGraph mg;

  // Initially, all strategies are unobserved -> should suggest many experiments
  auto suggestions = mg.suggest_meta_experiments(0.0);
  EXPECT_GT(suggestions.size(), 5);
  // Should be sorted by uncertainty descending
  for (size_t i = 1; i < suggestions.size(); ++i) {
    EXPECT_GE(suggestions[i - 1].current_uncertainty,
              suggestions[i].current_uncertainty);
  }
}

TEST(MetaCausalGraphTest, ObserveBuildStrategy) {
  MetaCausalGraph mg;

  mg.observe_build_strategy("my_build_strat", true, "build_ep_1");
  mg.observe_build_strategy("my_build_strat", true, "build_ep_2");

  auto preds = mg.predict("my_build_strat");
  EXPECT_GT(preds.size(), 0);

  // integration_test_passed should have high probability (2/2 success)
  for (const auto &[consequent, edge] : preds) {
    if (consequent == "integration_test_passed") {
      EXPECT_GT(edge.probability(), 0.7);
    }
  }
}

TEST(MetaCausalGraphTest, JSONPersistenceRoundTrip) {
  MetaCausalGraph mg;
  mg.observe_strategy("s1", "o1", true, "ep1");
  mg.observe_strategy("s2", "o2", false, "ep2");

  VerificationGap gap;
  gap.claim = "test gap";
  gap.command = "cmd";
  mg.record_gap(gap);

  json j = mg.to_json();
  auto mg2 = MetaCausalGraph::from_json(j);

  EXPECT_TRUE(mg2.has_edge("s1", "o1"));
  EXPECT_TRUE(mg2.has_edge("s2", "o2"));
  EXPECT_EQ(mg2.gap_count(), 1);
}

TEST(MetaCausalGraphTest, AllEdges) {
  MetaCausalGraph mg;
  mg.observe_strategy("s1", "o1", true, "ep1");
  mg.observe_strategy("s1", "o2", true, "ep2");
  mg.observe_strategy("s2", "o3", false, "ep3");

  auto edges = mg.all_edges();
  ASSERT_EQ(edges.size(), 3);

  // Check edge content
  bool found_s1_o1 = false;
  bool found_s2_o3 = false;
  for (const auto &[a, c, e] : edges) {
    if (a == "s1" && c == "o1")
      found_s1_o1 = true;
    if (a == "s2" && c == "o3")
      found_s2_o3 = true;
  }
  EXPECT_TRUE(found_s1_o1);
  EXPECT_TRUE(found_s2_o3);
}

} // namespace neaigon