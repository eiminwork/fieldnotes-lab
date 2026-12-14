#include "knowledge/causal_graph.hpp"
#include "types.hpp"
#include <cstdio>
#include <gtest/gtest.h>

using namespace neaigon;

static const std::string TEST_DB = "/tmp/neaigon_test_persist.db";

class PersistenceTest : public ::testing::Test {
protected:
  void SetUp() override { std::remove(TEST_DB.c_str()); }
  void TearDown() override { std::remove(TEST_DB.c_str()); }
};

TEST_F(PersistenceTest, ToJsonAndFromJson) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "ls");
  model.add_node("ls_output", NodeType::ABSTRACT);
  model.add_edge("ls", "ls_output", "produces");

  model.observe_edge("ls", "ls_output", true);
  model.observe_edge("ls", "ls_output", true);

  auto j = model.to_json();
  auto model2 = CausalModel::from_json(j);

  EXPECT_TRUE(model2.has_node("ls"));
  EXPECT_TRUE(model2.has_node("ls_output"));
  EXPECT_TRUE(model2.has_edge("ls", "ls_output"));

  auto *edge = model2.get_edge("ls", "ls_output");
  ASSERT_NE(edge, nullptr);
  EXPECT_GT(edge->probability(), 0.5);
}

TEST_F(PersistenceTest, SaveAndLoadFromDb) {
  {
    CausalModel model;
    model.add_node("ls", NodeType::COMMAND, "ls");
    model.add_node("cat", NodeType::COMMAND, "cat");
    model.add_edge("ls", "ls_output", "produces");
    model.observe_edge("ls", "ls_output", true);
    model.save_to_db(TEST_DB);
  }

  {
    CausalModel loaded = CausalModel::load_from_db(TEST_DB);
    EXPECT_TRUE(loaded.has_node("ls"));
    EXPECT_TRUE(loaded.has_node("cat"));
    EXPECT_TRUE(loaded.has_edge("ls", "ls_output"));

    auto *edge = loaded.get_edge("ls", "ls_output");
    ASSERT_NE(edge, nullptr);
    EXPECT_DOUBLE_EQ(edge->alpha, 2.0);
    EXPECT_GT(loaded.node_count(), 1);
    EXPECT_GT(loaded.edge_count(), 0);
  }
}

TEST_F(PersistenceTest, LoadFromEmptyDb) {
  CausalModel loaded = CausalModel::load_from_db(TEST_DB);
  EXPECT_EQ(loaded.node_count(), 0);
  EXPECT_EQ(loaded.edge_count(), 0);
}

TEST_F(PersistenceTest, RoundTripWithProbabilities) {
  {
    CausalModel model;
    model.add_edge("test_cmd", "test_success", "produces");
    // 8 successes, 2 failures
    for (int i = 0; i < 8; i++)
      model.observe_edge("test_cmd", "test_success", true);
    for (int i = 0; i < 2; i++)
      model.observe_edge("test_cmd", "test_success", false);
    model.save_to_db(TEST_DB);
  }

  {
    CausalModel loaded = CausalModel::load_from_db(TEST_DB);
    auto *edge = loaded.get_edge("test_cmd", "test_success");
    ASSERT_NE(edge, nullptr);
    // alpha = 1 + 8 = 9, beta = 1 + 2 = 3, probability = 9/12 = 0.75
    EXPECT_NEAR(edge->probability(), 0.75, 0.01);
    EXPECT_NEAR(edge->alpha, 9.0, 0.01);
    EXPECT_NEAR(edge->beta, 3.0, 0.01);
  }
}

TEST_F(PersistenceTest, NodeTypesAndVerifiedFlags) {
  {
    CausalModel model;
    model.add_node("verified_cmd", NodeType::COMMAND, "vc", true);
    model.add_node("file_node", NodeType::FILE, "myfile.txt");
    model.add_node("latent_node", NodeType::ABSTRACT, "hidden", false, true);
    model.add_edge("verified_cmd", "file_node", "outputs");
    model.save_to_db(TEST_DB);
  }

  {
    CausalModel loaded = CausalModel::load_from_db(TEST_DB);
    auto *vc = loaded.get_node("verified_cmd");
    ASSERT_NE(vc, nullptr);
    EXPECT_EQ(vc->type, NodeType::COMMAND);
    EXPECT_TRUE(vc->verified);

    auto *fn = loaded.get_node("file_node");
    ASSERT_NE(fn, nullptr);
    EXPECT_EQ(fn->type, NodeType::FILE);

    auto *ln = loaded.get_node("latent_node");
    ASSERT_NE(ln, nullptr);
    EXPECT_TRUE(ln->latent);

    EXPECT_TRUE(loaded.has_edge("verified_cmd", "file_node"));
  }
}