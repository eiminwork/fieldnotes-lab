#include "knowledge/causal_graph.hpp"
#include "learning/chain_learner.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(ChainLearnerTest, InitialState) {
  CausalModel model;
  ChainLearner cl(model);

  EXPECT_TRUE(cl.chains().empty());
}

TEST(ChainLearnerTest, DiscoverAllWithNoEdges) {
  CausalModel model;
  ChainLearner cl(model);

  cl.discover_all();
  EXPECT_TRUE(cl.chains().empty());
}

TEST(ChainLearnerTest, DiscoverAllWithEdges) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_node("sort", NodeType::COMMAND, "sort");
  model.add_edge("ls", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");
  model.add_edge("sort", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();

  auto chains = cl.chains();
  EXPECT_FALSE(chains.empty());
}

TEST(ChainLearnerTest, BestChains) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_node("sort", NodeType::COMMAND, "sort");
  model.add_edge("ls", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");
  model.add_edge("sort", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();

  auto best = cl.best_chains(3);
  EXPECT_FALSE(best.empty());
  EXPECT_LE(best.size(), 3);
  for (const auto &chain : best) {
    EXPECT_GE(chain.confidence, 0.0);
  }
}

TEST(ChainLearnerTest, SuggestRelatedCommands) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_node("sort", NodeType::COMMAND, "sort");
  model.add_edge("ls", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");
  model.add_edge("sort", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();

  auto related = cl.suggest_related_commands("ls");
  EXPECT_FALSE(related.empty());
}

TEST(ChainLearnerTest, SuggestRelatedUnknown) {
  CausalModel model;
  ChainLearner cl(model);

  auto related = cl.suggest_related_commands("nonexistent");
  EXPECT_TRUE(related.empty());
}

TEST(ChainLearnerTest, StoreChainsInGraph) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_edge("ls", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();
  EXPECT_NO_THROW(cl.store_chains_in_graph());
}

TEST(ChainLearnerTest, SequentialChainDiscovery) {
  CausalModel model;
  model.add_node("cmd1", NodeType::COMMAND, "command 1");
  model.add_node("cmd2", NodeType::COMMAND, "command 2");
  model.add_node("cmd3", NodeType::COMMAND, "command 3");
  model.add_edge("cmd1", "concept:domain", "causes");
  model.add_edge("cmd2", "concept:domain", "causes");
  model.add_edge("cmd3", "concept:domain", "causes");

  ChainLearner cl(model);
  cl.discover_all();
  auto chains = cl.chains();
  EXPECT_FALSE(chains.empty());
}

TEST(ChainLearnerTest, ParallelAlternatives) {
  CausalModel model;
  model.add_node("cmd1", NodeType::COMMAND, "command 1");
  model.add_node("cmd2", NodeType::COMMAND, "command 2");
  model.add_node("cmd3", NodeType::COMMAND, "command 3");
  model.add_edge("cmd1", "concept:domain", "causes");
  model.add_edge("cmd2", "concept:domain", "causes");
  model.add_edge("cmd3", "concept:domain", "causes");

  ChainLearner cl(model);
  cl.discover_all();
  EXPECT_NO_THROW(cl.chains());
}

TEST(ChainLearnerTest, PipelinePatterns) {
  CausalModel model;
  model.add_node("find", NodeType::COMMAND, "find");
  model.add_node("xargs", NodeType::COMMAND, "xargs");
  model.add_node("grep", NodeType::COMMAND, "grep");
  model.add_edge("find", "concept:filesystem", "causes");
  model.add_edge("xargs", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();
  auto chains = cl.chains();
  EXPECT_FALSE(chains.empty());
}

TEST(ChainLearnerTest, DiscoverAllMultipleCalls) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_edge("ls", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();
  size_t first_count = cl.chains().size();
  cl.discover_all();
  size_t second_count = cl.chains().size();
  EXPECT_EQ(first_count, second_count);
}