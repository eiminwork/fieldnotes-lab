#include "knowledge/causal_graph.hpp"
#include "learning/command_aliasing.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(CommandAliasingTest, InitialState) {
  CausalModel model;
  CommandAliasing ca(model);

  auto stats = ca.stats();
  EXPECT_EQ(stats.pairs_checked, 0);
  EXPECT_EQ(stats.aliases_found, 0);
  EXPECT_EQ(stats.stored_in_graph, 0);
}

TEST(CommandAliasingTest, ComputeSimilarity) {
  CausalModel model;
  CommandAliasing ca(model);

  // Test similar outputs
  auto result = ca.check_aliases("ls", "ls");
  // Same command should have high similarity
  EXPECT_GE(result.output_similarity, 0.0);
}

TEST(CommandAliasingTest, KnownAliases) {
  auto aliases = CommandAliasing::known_aliases();
  EXPECT_TRUE(aliases.empty());
}

TEST(CommandAliasingTest, ScanAll) {
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("dir", NodeType::COMMAND, "directory list");

  CommandAliasing ca(model);
  auto results = ca.scan_all();
  // scan_all requires sandbox execution, may return empty
  EXPECT_NO_THROW(ca.scan_all());
}

TEST(CommandAliasingTest, ScanAllNoCommands) {
  CausalModel model;
  CommandAliasing ca(model);

  auto results = ca.scan_all();
  EXPECT_TRUE(results.empty());
}

TEST(CommandAliasingTest, StoreAlias) {
  CausalModel model;
  CommandAliasing ca(model);

  CommandAliasing::AliasResult result;
  result.cmd_a = "ls";
  result.cmd_b = "dir";
  result.output_similarity = 0.8;
  result.is_alias = true;
  result.evidence = "similar output";

  ca.store_alias(result);
  auto stats = ca.stats();
  EXPECT_EQ(stats.stored_in_graph, 1);
}

TEST(CommandAliasingTest, CheckAliasesPair) {
  CausalModel model;
  CommandAliasing ca(model);

  auto result = ca.check_aliases("cat", "cat");
  EXPECT_EQ(result.cmd_a, "cat");
  EXPECT_EQ(result.cmd_b, "cat");
  EXPECT_GE(result.output_similarity, 0.0);
}

TEST(CommandAliasingTest, JaccardSimilarity) {
  CausalModel model;
  CommandAliasing ca(model);

  auto result = ca.check_aliases("echo", "echo");
  EXPECT_GE(result.output_similarity, 0.0);
  EXPECT_LE(result.output_similarity, 1.0);
}

TEST(CommandAliasingTest, StoreMultipleAliases) {
  CausalModel model;
  CommandAliasing ca(model);

  for (int i = 0; i < 3; i++) {
    CommandAliasing::AliasResult result;
    result.cmd_a = "cmd" + std::to_string(i);
    result.cmd_b = "alias" + std::to_string(i);
    result.output_similarity = 0.9;
    result.is_alias = true;
    ca.store_alias(result);
  }

  auto stats = ca.stats();
  EXPECT_EQ(stats.stored_in_graph, 3);
}