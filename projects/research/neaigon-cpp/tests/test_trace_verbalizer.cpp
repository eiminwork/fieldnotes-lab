#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/interactive_refiner.hpp"
#include "learning/trace_verbalizer.hpp"
#include "types.hpp"
#include <cstdio>
#include <gtest/gtest.h>
#include <string>

using namespace neaigon;

// -------------------------------------------------------------------
// Tests for Layer 5: TraceVerbalizer & InteractiveRefiner
// -------------------------------------------------------------------

class TraceVerbalizerTest : public ::testing::Test {
protected:
  void SetUp() override {
    // Use a temp DB to avoid conflicts
    std::remove("/tmp/test_neaigon_layer5.db");
    model_ = std::make_unique<CausalModel>();
    memory_ = std::make_unique<PatternMemory>("/tmp/test_neaigon_layer5.db");
    verbalizer_ = std::make_unique<TraceVerbalizer>(*model_, *memory_);
    refiner_ =
        std::make_unique<InteractiveRefiner>(*model_, *memory_, *verbalizer_);
  }

  void TearDown() override {
    memory_->close();
    std::remove("/tmp/test_neaigon_layer5.db");
  }

  std::unique_ptr<CausalModel> model_;
  std::unique_ptr<PatternMemory> memory_;
  std::unique_ptr<TraceVerbalizer> verbalizer_;
  std::unique_ptr<InteractiveRefiner> refiner_;
};

// Test 1: TraceVerbalizer on a non-existent node returns uncertainty
TEST_F(TraceVerbalizerTest, TraceUnknownNode) {
  auto trace = verbalizer_->trace_belief("nonexistent_command");
  EXPECT_FALSE(trace.verified);
  EXPECT_EQ(trace.node_id, "nonexistent_command");
}

// Test 2: TraceVerbalizer on a command with edges
TEST_F(TraceVerbalizerTest, TraceKnownCommand) {
  // Add a command node with an edge
  model_->add_node("ls", NodeType::COMMAND, "list directory contents", true,
                   false);
  model_->add_edge("ls", "ls_success", "produces");
  model_->observe_edge("ls", "ls_success", true);
  model_->observe_edge("ls", "ls_success", true);
  model_->observe_edge("ls", "ls_success", true);

  auto trace = verbalizer_->trace_command_belief("ls");
  EXPECT_TRUE(trace.verified);
  EXPECT_EQ(trace.node_id, "ls");
  EXPECT_GT(trace.current_confidence, 0.7);
  EXPECT_GE(trace.total_observations, 3);
}

// Test 3: TraceVerbalizer explain_why finds matching nodes
TEST_F(TraceVerbalizerTest, ExplainWhy) {
  model_->add_node("mkdir", NodeType::COMMAND, "make directories", true, false);
  model_->add_edge("mkdir", "mkdir_success", "produces");
  model_->observe_edge("mkdir", "mkdir_success", true);

  std::string explanation = verbalizer_->explain_why("mkdir");
  EXPECT_NE(explanation.find("mkdir"), std::string::npos);
  EXPECT_NE(explanation.find("VERIFIED"), std::string::npos);
}

// Test 4: InteractiveRefiner needs_refinement for unknown command
TEST_F(TraceVerbalizerTest, NeedsRefinementUnknown) {
  Intent intent;
  intent.tool = "unknown_cmd";

  EXPECT_TRUE(refiner_->needs_refinement(intent));
}

// Test 5: InteractiveRefiner needs_refinement for known command (high conf)
TEST_F(TraceVerbalizerTest, DoesNotNeedRefinement) {
  model_->add_node("ls", NodeType::COMMAND, "", true, false);
  model_->add_edge("ls", "ls_success", "produces");
  model_->observe_edge("ls", "ls_success", true);
  model_->observe_edge("ls", "ls_success", true);

  Intent intent;
  intent.tool = "ls";

  EXPECT_FALSE(refiner_->needs_refinement(intent, 0.3));
}

// Test 6: InteractiveRefiner feedback processing (correction)
TEST_F(TraceVerbalizerTest, ProcessCorrection) {
  model_->add_node("old_command", NodeType::COMMAND, "", true, false);
  model_->add_edge("old_command", "old_command_success", "produces");

  std::string response =
      refiner_->process_feedback("old_command", "new_command");

  EXPECT_NE(response.find("correct"), std::string::npos);
  EXPECT_TRUE(model_->has_node("new_command"));
}

// Test 7: InteractiveRefiner feedback processing (confirmation)
TEST_F(TraceVerbalizerTest, ProcessConfirmation) {
  model_->add_node("ls", NodeType::COMMAND, "", true, false);
  model_->add_edge("ls", "ls_success", "produces");

  std::string response = refiner_->process_feedback("ls", "yes");

  EXPECT_NE(response.find("Confirmed"), std::string::npos);
}

// Test 8: InteractiveRefiner find_alternatives for known commands
TEST_F(TraceVerbalizerTest, FindAlternatives) {
  // Add commands sharing a concept
  model_->add_node("concept:list", NodeType::CONCEPT, "listing concept", true,
                   false);
  model_->add_node("ls", NodeType::COMMAND, "", true, false);
  model_->add_node("ls_docs", NodeType::DOCUMENTATION, "ls docs", true, false);
  model_->add_edge("ls", "ls_docs", "describes");
  model_->add_edge("ls_docs", "concept:list", "describes");
  model_->add_node("find", NodeType::COMMAND, "", true, false);
  model_->add_edge("find", "ls_docs", "describes");

  // Test that private method is properly invoked via refine_intent
  Intent intent;
  intent.tool = "ls";
  Action action = refiner_->refine_intent(intent, "list files");

  EXPECT_EQ(action.command, "ls");
}

// Test 9: TraceVerbalizer explain_failure
TEST_F(TraceVerbalizerTest, ExplainFailure) {
  model_->add_node("missing_cmd", NodeType::COMMAND, "", false, false);

  Prediction prediction;
  prediction.command = "missing_cmd";
  prediction.success_probability = 0.5;

  Observation observation;
  observation.exit_code = 127;
  observation.stderr_str = "command not found: missing_cmd";

  std::string explanation =
      verbalizer_->explain_failure("missing_cmd", prediction, observation);

  EXPECT_NE(explanation.find("127"), std::string::npos);
  EXPECT_NE(explanation.find("not found"), std::string::npos);
}

// Test 10: Generate and run property tests
TEST_F(TraceVerbalizerTest, PropertyTests) {
  // Test property generation for ls
  auto tests = refiner_->generate_property_tests("ls");
  ASSERT_GT(tests.size(), 0);

  // Run tests against a mock observation
  Observation obs;
  obs.exit_code = 0;
  obs.stdout_str = "file1.txt\nfile2.txt\n";

  auto results = refiner_->run_property_tests("ls", obs);
  ASSERT_GT(results.size(), 0);

  // At least one test should pass
  bool any_passed = false;
  for (const auto &[desc, passed] : results) {
    if (passed)
      any_passed = true;
  }
  EXPECT_TRUE(any_passed);
}

// Test 11: Explain why not for unknown command
TEST_F(TraceVerbalizerTest, ExplainWhyNotUnknown) {
  std::string explanation = verbalizer_->explain_why_not("why not nonexistent_cmd");
  EXPECT_FALSE(explanation.empty());
  EXPECT_NE(explanation.find("not in my knowledge"), std::string::npos);
}

// Test 12: Explain why not for refuted command
TEST_F(TraceVerbalizerTest, ExplainWhyNotRefuted) {
  model_->add_node("bad_cmd", NodeType::COMMAND, "a bad command", true, false);
  model_->add_node("bad_out", NodeType::ABSTRACT, "bad output");
  model_->add_edge("bad_cmd", "bad_out", "causes", ProvenanceType::SANDBOX);
  auto *edge = model_->get_edge("bad_cmd", "bad_out");
  ASSERT_TRUE(edge);
  edge->refute();

  std::string explanation = verbalizer_->explain_why_not("why not bad_cmd");
  EXPECT_FALSE(explanation.empty());
  EXPECT_NE(explanation.find("REFUTED"), std::string::npos);
}

// Test 13: Explain why not for stale edge
TEST_F(TraceVerbalizerTest, ExplainWhyNotStale) {
  model_->add_node("old_cmd", NodeType::COMMAND, "old command", true, false);
  model_->add_node("old_out", NodeType::ABSTRACT, "old output");
  model_->add_edge("old_cmd", "old_out", "causes", ProvenanceType::SANDBOX);
  auto *edge = model_->get_edge("old_cmd", "old_out");
  ASSERT_TRUE(edge);
  edge->mark_stale();

  std::string explanation = verbalizer_->explain_why_not("why not old_cmd");
  EXPECT_FALSE(explanation.empty());
  EXPECT_NE(explanation.find("STALE"), std::string::npos);
}

// Test 14: Explain why not edge for refuted pair
TEST_F(TraceVerbalizerTest, ExplainWhyNotEdge) {
  model_->add_node("cmd", NodeType::COMMAND, "command", true, false);
  model_->add_node("out", NodeType::ABSTRACT, "output");
  model_->add_edge("cmd", "out", "causes", ProvenanceType::SANDBOX);
  auto *edge = model_->get_edge("cmd", "out");
  ASSERT_TRUE(edge);
  edge->refute();

  std::string explanation = verbalizer_->explain_why_not_edge("cmd", "out");
  EXPECT_FALSE(explanation.empty());
  EXPECT_NE(explanation.find("REFUTED"), std::string::npos);
}