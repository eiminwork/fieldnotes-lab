#include "engine/local_sandbox.hpp"
#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/code_assembler.hpp"
#include "learning/error_analyst.hpp"
#include "learning/self_improver.hpp"
#include "learning/property_test.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

// Test SelfImprover static and stats methods without needing a full sandbox

TEST(SelfImproverTest, InitialStats) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);
  auto stats = si.stats();
  EXPECT_EQ(stats.total_attempts, 0);
  EXPECT_EQ(stats.successful_improvements, 0);
  EXPECT_EQ(stats.failed_attempts, 0);
}

TEST(SelfImproverTest, RecordsInitiallyEmpty) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);
  EXPECT_TRUE(si.records().empty());
}

TEST(SelfImproverTest, CommonFailurePatternsInitiallyEmpty) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);
  auto patterns = si.common_failure_patterns();
  EXPECT_TRUE(patterns.empty());
}

TEST(SelfImproverTest, SuccessfulFixesInitiallyEmpty) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);
  auto fixes = si.successful_fixes();
  EXPECT_TRUE(fixes.empty());
}

TEST(SelfImproverTest, RegressionTestsInitial) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);
  int result = si.run_regression_tests();
  EXPECT_EQ(result, 0);
}

TEST(SelfImproverTest, StoreImprovement) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);

  ImprovementRecord record;
  record.original_spec = "reverse a string";
  record.language = "python";
  record.original_source = "def reverse(s): return s[::-1]";
  record.improved_source = "def reverse(s): return ''.join(reversed(s))";
  record.error_type = "compile_error";
  record.test_case = "test_reverse";
  record.expected_vs_actual = "expected 'olleh' got 'olleh'";
  record.regression_passed = true;
  record.improvement_stored = true;
  record.old_confidence = 0.5;
  record.new_confidence = 0.8;

  si.store_improvement(record);
  EXPECT_TRUE(model.has_node("improvement:python:reverse a string"));
  EXPECT_TRUE(model.has_node("failure_pattern:compile_error"));
}

TEST(SelfImproverTest, StoreMultipleImprovements) {
  CausalModel model;
  PatternMemory memory(":memory:");
  SandboxManager sandbox("/var/sandbox/rootfs");
  CodeAssembler assembler(sandbox);
  ErrorAnalyst analyst;

  SelfImprover si(model, memory, assembler, analyst, sandbox);

  for (int i = 0; i < 3; i++) {
    ImprovementRecord record;
    record.original_spec = "test " + std::to_string(i);
    record.language = "python";
    record.error_type = "error_" + std::to_string(i);
    si.store_improvement(record);
  }

  EXPECT_TRUE(model.has_node("improvement:python:test 0"));
  EXPECT_TRUE(model.has_node("improvement:python:test 1"));
  EXPECT_TRUE(model.has_node("improvement:python:test 2"));
}