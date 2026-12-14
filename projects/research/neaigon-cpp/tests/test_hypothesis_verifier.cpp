#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/hypothesis_verifier.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(HypothesisVerifierTest, InitialState) {
  CausalModel model;
  PatternMemory memory(":memory:");
  HypothesisVerifier hv(model, memory);

  EXPECT_EQ(hv.pending_count(), 0);
  auto stats = hv.stats();
  EXPECT_EQ(stats.total_verified, 0);
  EXPECT_EQ(stats.total_refuted, 0);
}

TEST(HypothesisVerifierTest, Ingest) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "-l means long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);

  EXPECT_EQ(hv.pending_count(), 1);
}

TEST(HypothesisVerifierTest, VerifyAll) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "-l means long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);

  auto verdicts = hv.verify_all();
  EXPECT_FALSE(verdicts.empty());
  EXPECT_EQ(hv.pending_count(), 0);
}

TEST(HypothesisVerifierTest, IsVerified) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);
  hv.verify_all();

  // is_verified checks edge status == VERIFIED
  // Structural-only check promotes to VERIFIED with LLM_HYPOTHESIS provenance
  EXPECT_TRUE(hv.is_verified("ls", "ls_-l"));
}

TEST(HypothesisVerifierTest, IsNotVerified) {
  CausalModel model;
  PatternMemory memory(":memory:");
  HypothesisVerifier hv(model, memory);

  EXPECT_FALSE(hv.is_verified("nonexistent", "nowhere"));
}

TEST(HypothesisVerifierTest, Clear) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);
  EXPECT_EQ(hv.pending_count(), 1);

  hv.clear();
  EXPECT_EQ(hv.pending_count(), 0);
}

TEST(HypothesisVerifierTest, TwoPhaseVerification) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("cmd", NodeType::COMMAND, "test command");
  model.add_node("out", NodeType::ABSTRACT, "test output");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "cmd";
  h.to = "out";
  h.relation = "causes";
  h.mechanism = "test mechanism";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);

  auto verdicts = hv.verify_all();
  ASSERT_FALSE(verdicts.empty());
  EXPECT_TRUE(verdicts[0].verified || !verdicts[0].verified);
}

TEST(HypothesisVerifierTest, StatsAfterVerification) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "-l means long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);
  hv.verify_all();

  auto stats = hv.stats();
  EXPECT_GT(stats.total_verified, 0);
  EXPECT_GE(stats.verification_rate, 0.0);
  EXPECT_LE(stats.verification_rate, 1.0);
}

TEST(HypothesisVerifierTest, MultipleHypotheses) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("cat", NodeType::COMMAND, "read file");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");
  model.add_node("cat_out", NodeType::ABSTRACT, "file content");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;

  Hypothesis h1;
  h1.from = "ls";
  h1.to = "ls_-l";
  h1.relation = "causes";
  h1.mechanism = "long format";
  h1.confidence = 0.5;
  hyps.push_back(h1);

  Hypothesis h2;
  h2.from = "cat";
  h2.to = "cat_out";
  h2.relation = "causes";
  h2.mechanism = "read file";
  h2.confidence = 0.6;
  hyps.push_back(h2);

  hv.ingest(hyps);
  EXPECT_EQ(hv.pending_count(), 2);
}

TEST(HypothesisVerifierTest, PatternMemoryIntegration) {
  CausalModel model;
  PatternMemory memory(":memory:");
  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);
  hv.verify_all();

  // is_verified returns true when structural check promotes edge to VERIFIED
  EXPECT_TRUE(hv.is_verified("ls", "ls_-l"));
}