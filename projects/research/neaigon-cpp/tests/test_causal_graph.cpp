#include "knowledge/causal_graph.hpp"
#include "types.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(CausalGraphTest, AddNode) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "ls");
  EXPECT_TRUE(model.has_node("ls"));
  EXPECT_EQ(model.node_count(), 1);

  const auto *node = model.get_node("ls");
  ASSERT_NE(node, nullptr);
  EXPECT_EQ(node->type, NodeType::COMMAND);
}

TEST(CausalGraphTest, AddEdge) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND);
  model.add_node("ls_output", NodeType::ABSTRACT);
  model.add_edge("ls", "ls_output", "produces");

  EXPECT_TRUE(model.has_edge("ls", "ls_output"));
  EXPECT_EQ(model.edge_count(), 1);

  auto *edge = model.get_edge("ls", "ls_output");
  ASSERT_NE(edge, nullptr);
  EXPECT_DOUBLE_EQ(edge->probability(), 0.5); // Beta(1,1)
  EXPECT_GT(edge->uncertainty(), 0.0);
}

TEST(CausalGraphTest, BayesianUpdate) {
  CausalModel model;
  model.add_node("test_cmd", NodeType::COMMAND);
  model.add_node("test_success", NodeType::ABSTRACT);
  model.add_edge("test_cmd", "test_success", "produces");

  auto *edge = model.get_edge("test_cmd", "test_success");
  ASSERT_NE(edge, nullptr);
  EXPECT_DOUBLE_EQ(edge->probability(), 0.5);

  // Observe 3 successes
  model.observe_edge("test_cmd", "test_success", true);
  model.observe_edge("test_cmd", "test_success", true);
  model.observe_edge("test_cmd", "test_success", true);

  EXPECT_GT(edge->probability(), 0.5); // Should be > 0.5 now
  EXPECT_LT(edge->uncertainty(), 1.0); // Should have decreased
}

TEST(CausalGraphTest, MostUncertainEdge) {
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND);
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "produces");

  // Add a second edge with more observations (lower uncertainty)
  model.add_node("cmd_b", NodeType::COMMAND);
  model.add_node("out_b", NodeType::ABSTRACT);
  model.add_edge("cmd_b", "out_b", "produces");

  // Observe cmd_b several times to lower its uncertainty
  for (int i = 0; i < 10; ++i) {
    model.observe_edge("cmd_b", "out_b", true);
  }

  auto [from, to, edge] = model.most_uncertain_edge();
  EXPECT_EQ(from, "cmd_a"); // cmd_a should have higher uncertainty
}

TEST(CausalGraphTest, Predict) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND);
  model.add_node("ls_output", NodeType::ABSTRACT);
  model.add_edge("ls", "ls_output", "produces");

  auto predictions = model.predict("ls");
  ASSERT_EQ(predictions.size(), 1);
  EXPECT_EQ(predictions[0].first, "ls_output");
  EXPECT_DOUBLE_EQ(predictions[0].second.probability(), 0.5);
}

TEST(CausalGraphTest, ToJsonAndFromJson) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "ls");
  model.add_node("ls_output", NodeType::ABSTRACT);
  model.add_edge("ls", "ls_output", "produces");

  // Observe some successes
  model.observe_edge("ls", "ls_output", true);
  model.observe_edge("ls", "ls_output", true);

  auto j = model.to_json();

  // Reconstruct
  auto model2 = CausalModel::from_json(j);
  EXPECT_TRUE(model2.has_node("ls"));
  EXPECT_TRUE(model2.has_node("ls_output"));
  EXPECT_TRUE(model2.has_edge("ls", "ls_output"));

  auto *edge = model2.get_edge("ls", "ls_output");
  ASSERT_NE(edge, nullptr);
  EXPECT_GT(edge->probability(), 0.5); // 2 successes, 0 failures
}

TEST(CausalGraphTest, SaveAndLoadFromDb) {
  const std::string test_db = "/tmp/neaigon_test_causal.db";
  std::remove(test_db.c_str());

  {
    CausalModel model;
    model.add_node("ls", NodeType::COMMAND, "ls");
    model.add_node("cat", NodeType::COMMAND, "cat");
    model.add_edge("ls", "ls_output", "produces");
    model.observe_edge("ls", "ls_output", true);
    model.save_to_db(test_db);
  }

  {
    CausalModel loaded = CausalModel::load_from_db(test_db);
    EXPECT_TRUE(loaded.has_node("ls"));
    EXPECT_TRUE(loaded.has_node("cat"));
    EXPECT_TRUE(loaded.has_edge("ls", "ls_output"));

    auto *edge = loaded.get_edge("ls", "ls_output");
    ASSERT_NE(edge, nullptr);
    EXPECT_DOUBLE_EQ(edge->alpha, 2.0); // 1 initial + 1 observation
    EXPECT_GT(loaded.node_count(), 1);
    EXPECT_GT(loaded.edge_count(), 0);
  }

  std::remove(test_db.c_str());
}

TEST(CausalGraphTest, AutoAddNodeOnEdge) {
  CausalModel model;
  // Should auto-add ls and ls_output nodes
  model.add_edge("ls", "ls_output", "produces");

  EXPECT_TRUE(model.has_node("ls"));
  EXPECT_TRUE(model.has_node("ls_output"));
  EXPECT_EQ(model.node_count(), 2);
  EXPECT_EQ(model.edge_count(), 1);
}