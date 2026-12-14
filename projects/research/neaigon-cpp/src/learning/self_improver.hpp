#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/code_assembler.hpp"
#include "learning/error_analyst.hpp"
#include "learning/property_test.hpp"
#include "types.hpp"
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// ImprovementRecord — stores the history of a self-improvement cycle.
// The engine learns which coding patterns cause failures and avoids
// them proactively over time.
// -------------------------------------------------------------------
struct ImprovementRecord {
  std::string
      original_spec;    // e.g., "write a java function that reverses a string"
  std::string language; // e.g., "java"
  std::string original_source;     // The generated code that failed
  std::string improved_source;     // The regenerated code after fix
  std::string error_type;          // e.g., "compile_error", "test_failure"
  std::string test_case;           // The specific test case that failed
  std::string expected_vs_actual;  // What was expected vs what happened
  bool regression_passed = false;  // Did all prior tests pass?
  bool improvement_stored = false; // Was the improvement stored in graph?
  double old_confidence = 0.0;
  double new_confidence = 0.0;
  std::string timestamp;
};

// -------------------------------------------------------------------
// SelfImprover — code reflection loop that enables the engine to
// improve its own generated code.
//
// Flow:
//   1. CodeAssembler generates code → fails property test
//   2. SelfImprover captures the failing test case
//   3. ErrorAnalyst analyzes the error (50+ patterns)
//   4. SelfImprover regenerates code with fix applied
//   5. Runs ALL previous tests (regression: N+1)
//   6. If all pass, stores improvement in causal graph:
//      - Creates "generated:lang:name → failed_with:error_type" edge
//      - Updates Beta distribution (alpha++, or beta++ for failures)
//   7. Over time, the engine learns which patterns cause failures
// -------------------------------------------------------------------
class SelfImprover {
public:
  SelfImprover(CausalModel &model, PatternMemory &memory,
               CodeAssembler &assembler, ErrorAnalyst &analyst,
               SandboxManager &sandbox);

  // Attempt to improve a piece of generated code that failed
  // Returns: the improved source code (empty if improvement failed)
  std::string attempt_improvement(const CodeSpec &spec,
                                  const std::string &failing_source,
                                  const Observation &failure_obs,
                                  const std::string &test_case,
                                  const std::string &expected);

  // Run regression tests: verify ALL previously stored improvements
  // still pass. Returns: number of regressions that passed.
  int run_regression_tests();

  // Store improvement in the causal graph
  void store_improvement(const ImprovementRecord &record);

  // Query: what failure patterns are most common?
  std::vector<std::pair<std::string, int>> common_failure_patterns() const;

  // Query: what improvement patterns are most successful?
  std::vector<std::pair<std::string, double>> successful_fixes() const;

  // Get all improvement records
  const std::vector<ImprovementRecord> &records() const { return records_; }

  // Stats
  struct ImproverStats {
    int total_attempts = 0;
    int successful_improvements = 0;
    int failed_attempts = 0;
    int regression_tests_passed = 0;
    int regression_tests_failed = 0;
    double improvement_rate = 0.0;
  };
  const ImproverStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;
  CodeAssembler &assembler_;
  ErrorAnalyst &analyst_;
  SandboxManager &sandbox_;
  ImproverStats stats_;
  std::vector<ImprovementRecord> records_;

  // Track failure patterns: error_type -> count
  std::unordered_map<std::string, int> failure_patterns_;
  // Track successful fixes: fix_pattern -> success_rate
  std::unordered_map<std::string, std::pair<int, int>> fix_success_;

  // Recompile and re-test the improved code
  CodeVerificationResult verify_improvement(const CodeSpec &spec,
                                            const std::string &source);

  // Apply ErrorAnalyst's fix suggestion to the generated code
  std::string apply_fix(const std::string &source, const std::string &language,
                        const ErrorAnalyst::ErrorAnalysis &analysis);

  // Generate a regression test from a stored successful improvement
  bool run_regression_test(const ImprovementRecord &record);
};

} // namespace neaigon