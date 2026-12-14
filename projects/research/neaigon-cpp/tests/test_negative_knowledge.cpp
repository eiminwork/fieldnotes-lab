#include "knowledge/causal_graph.hpp"
#include "learning/negative_knowledge.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(NegativeKnowledgeTest, InitialState) {
  CausalModel model;
  NegativeKnowledge nk(model);

  EXPECT_EQ(nk.count(), 0);
}

TEST(NegativeKnowledgeTest, RecordRefutation) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("bad_option", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd", "bad_option", "syntax error: unexpected token");

  EXPECT_EQ(nk.count(), 1);
  EXPECT_TRUE(nk.is_refuted("cmd", "bad_option"));
  EXPECT_TRUE(nk.has_any_refuted("cmd"));
}

TEST(NegativeKnowledgeTest, NotRefuted) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);

  NegativeKnowledge nk(model);
  EXPECT_FALSE(nk.is_refuted("cmd", "nonexistent"));
  EXPECT_FALSE(nk.has_any_refuted("cmd"));
}

TEST(NegativeKnowledgeTest, ExplainRefutation) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("bad_option", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd", "bad_option", "permission denied");
  std::string explanation = nk.explain_refutation("cmd", "bad_option");
  EXPECT_FALSE(explanation.empty());
  EXPECT_NE(explanation.find("permission denied"), std::string::npos);
}

TEST(NegativeKnowledgeTest, CategorizeReason) {
  EXPECT_EQ(NegativeKnowledge::categorize_reason("syntax error"), "syntax");
  EXPECT_EQ(NegativeKnowledge::categorize_reason("permission denied"), "permission");
  EXPECT_EQ(NegativeKnowledge::categorize_reason("out of memory"), "memory");
  EXPECT_EQ(NegativeKnowledge::categorize_reason("timeout occurred"), "timing");
  EXPECT_EQ(NegativeKnowledge::categorize_reason("undefined variable"), "semantic");
  EXPECT_EQ(NegativeKnowledge::categorize_reason("unknown error"), "other");
}

TEST(NegativeKnowledgeTest, BatchRecordDedup) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("opt1", NodeType::ABSTRACT);
  model.add_node("opt2", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd", "opt1", "first error");
  nk.record_batch({{"cmd", "opt1", "duplicate error"},
                   {"cmd", "opt2", "new error"}});

  EXPECT_EQ(nk.count(), 2);
}

TEST(NegativeKnowledgeTest, Stats) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("opt1", NodeType::ABSTRACT);
  model.add_node("opt2", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd", "opt1", "syntax error: bad token");
  nk.record("cmd", "opt2", "permission denied");

  auto stats = nk.stats();
  EXPECT_EQ(stats.total_refuted, 2);
  EXPECT_EQ(stats.syntax_errors, 1);
  EXPECT_EQ(stats.permission_errors, 1);
}

TEST(NegativeKnowledgeTest, ByCategory) {
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("opt1", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd", "opt1", "syntax error: bad token");

  auto by_cat = nk.by_category();
  EXPECT_FALSE(by_cat.empty());
  EXPECT_GE(by_cat.size(), 1);
}

TEST(NegativeKnowledgeTest, AllRefuted) {
  CausalModel model;
  model.add_node("cmd1", NodeType::COMMAND);
  model.add_node("cmd2", NodeType::COMMAND);
  model.add_node("opt1", NodeType::ABSTRACT);
  model.add_node("opt2", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);
  nk.record("cmd1", "opt1", "error 1");
  nk.record("cmd2", "opt2", "error 2");

  auto all = nk.all_refuted();
  EXPECT_EQ(all.size(), 2);
}

TEST(NegativeKnowledgeTest, NoRefutationsForUnknown) {
  CausalModel model;
  NegativeKnowledge nk(model);
  EXPECT_FALSE(nk.has_any_refuted("nonexistent"));
  EXPECT_EQ(nk.count(), 0);
}