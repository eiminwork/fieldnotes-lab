#include "engine/observer.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

class ObserverTest : public ::testing::Test {
protected:
  CausalModel model;
  PatternMemory *memory = nullptr;

  void SetUp() override {
    memory = new PatternMemory("/tmp/neaigon_test_observer.db");
  }

  void TearDown() override {
    delete memory;
    std::remove("/tmp/neaigon_test_observer.db");
  }
};

TEST_F(ObserverTest, CreatesSuccessNodeForExitZero) {
  Observer observer(model, *memory);
  Prediction pred;
  pred.command = "echo";
  pred.success_probability = 0.5;

  Observation obs;
  obs.exit_code = 0;
  obs.stdout_str = "hello\n";

  observer.learn("echo", pred, obs);

  // Should have created the command node
  EXPECT_TRUE(model.has_node("echo"));
  EXPECT_TRUE(model.has_node("echo_discovered"));

  // Should have a success edge
  auto edges = model.predict("echo");
  bool has_success = false;
  for (const auto &[target, edge] : edges) {
    if (target == "echo_success") {
      has_success = true;
      EXPECT_EQ(edge.alpha, 2.0); // Initial 1.0 + 1 for success
    }
  }
  EXPECT_TRUE(has_success);
}

TEST_F(ObserverTest, CreatesLatentInstallationForMissingCommand) {
  Observer observer(model, *memory);
  Prediction pred;

  Observation obs;
  obs.exit_code = 127;
  obs.stderr_str = "command not found: nonexistent_cmd";

  observer.learn("nonexistent_cmd", pred, obs);

  // Seed rules should create installation node
  EXPECT_TRUE(model.has_node("installation"));
}

TEST_F(ObserverTest, CreatesPermissionErrorForPermissionDenied) {
  Observer observer(model, *memory);
  Prediction pred;
  pred.success_probability = 0.9; // High confidence, so mismatch triggers

  Observation obs;
  obs.exit_code = 1;
  obs.stderr_str = "Permission denied";

  observer.learn("restricted_cmd", pred, obs);

  // Should have recorded the failure in the success edge
  EXPECT_TRUE(model.has_node("restricted_cmd"));
  EXPECT_TRUE(model.has_node("permission_error"));
}

TEST_F(ObserverTest, LearnUpdatesBetaDistribution) {
  Observer observer(model, *memory);

  // First observation: success
  Prediction pred_success;
  Observation obs_success;
  obs_success.exit_code = 0;
  observer.learn("test_cmd", pred_success, obs_success);

  // Second observation: failure
  Prediction pred_fail;
  Observation obs_fail;
  obs_fail.exit_code = 1;
  observer.learn("test_cmd", pred_fail, obs_fail);

  // Edge should exist with alpha=2 (1+1 success) and beta=2 (1+1 failure)
  auto *edge = model.get_edge("test_cmd", "test_cmd_success");
  ASSERT_NE(edge, nullptr);

  // alpha starts at 1.0, success adds 1: total 2.0
  // beta starts at 1.0, failure adds 1: total 2.0
  EXPECT_DOUBLE_EQ(edge->alpha, 2.0);
  EXPECT_DOUBLE_EQ(edge->beta, 2.0);

  // Probability should be 0.5 (2/4)
  EXPECT_DOUBLE_EQ(edge->probability(), 0.5);
}

TEST_F(ObserverTest, ExperimentQueueIntegration) {
  Observer observer(model, *memory);

  // The observer should have an experiment queue
  EXPECT_EQ(observer.experiments().pending_count(), 0);
  EXPECT_FALSE(observer.experiments().has_pending());
}

TEST_F(ObserverTest, RecordVerificationTracksAccuracy) {
  Observer observer(model, *memory);

  // Just verify it doesn't crash
  observer.record_verification("test_cmd", "--flag", true);
  observer.record_verification("test_cmd", "--other-flag", false);

  // Access doc parser stats (should be accessible)
  EXPECT_EQ(observer.doc_parser().total_verifications(), 2);
}

TEST_F(ObserverTest, OnCommandConfirmedCallbackFires) {
  Observer observer(model, *memory);

  bool callback_fired = false;
  observer.on_command_confirmed = [&](const std::string &cmd) {
    callback_fired = true;
    EXPECT_EQ(cmd, "existing_cmd");
  };

  Prediction pred;
  Observation obs;
  obs.exit_code = 0; // exit != 127 should fire callback
  observer.learn("existing_cmd", pred, obs);

  EXPECT_TRUE(callback_fired);
}