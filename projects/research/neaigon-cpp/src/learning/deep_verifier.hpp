#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/documentation_source.hpp"
#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// ParameterTest — a single parameter combination to test
// -------------------------------------------------------------------
struct ParameterTest {
  std::string param_name;
  std::string test_value;
  std::string description; // "boundary", "typical", "edge", "negative"
};

// -------------------------------------------------------------------
// DeepVerificationResult — what we learned from parameter-space testing
// -------------------------------------------------------------------
struct DeepVerificationResult {
  std::string function_name;
  std::string language;

  // Return type discovery
  std::string observed_return_type;
  std::string expected_return_type;
  bool return_type_matches = false;

  // Parameter effects
  std::vector<std::string> parameter_names;
  std::vector<std::pair<std::string, std::string>>
      param_value_effects; // (param=value, effect)

  // Behavioral assertions verified
  std::vector<std::string> verified_behaviors;
  std::vector<std::string> refuted_behaviors;

  // Generated test code that passed
  std::string test_code;
  std::string test_output;

  bool all_passed = false;
  double confidence = 0.0;
};

// -------------------------------------------------------------------
// DeepVerifier — goes beyond exit_code learning.
//
// For each function claim, generates and runs:
//   1. Return-type test (call function, inspect type())
//   2. Parameter-space sweep (test boundary/normal/edge values per param)
//   3. Behavioral assertion tests (claimed behaviors from docs)
//   4. Type-inference tests (what types does it accept/reject?)
//
// Stores learned facts as structured edges in the causal graph.
// -------------------------------------------------------------------
class DeepVerifier {
public:
  DeepVerifier(SandboxManager &sandbox, CausalModel *model);

  /// Verify a single function claim in depth.
  /// Generates test code, runs in sandbox, records all discoveries.
  DeepVerificationResult verify_claim(const DocClaim &claim,
                                      const std::string &language);

  /// Generate test code for return-type discovery.
  static std::string
  generate_return_type_test(const std::string &func_name,
                            const std::string &language,
                            const std::vector<std::string> &param_specs);

  /// Generate parameter-sweep tests (test each parameter at multiple values).
  static std::string
  generate_parameter_sweep(const std::string &func_name,
                           const std::string &language,
                           const std::vector<std::string> &params,
                           const std::string &return_type_hint);

  /// Generate behavioral assertion test from a predicate.
  static std::string generate_behavior_test(
      const std::string &func_name, const std::string &language,
      const std::string &predicate, const std::vector<std::string> &params);

  /// Store learned facts into the causal graph.
  void store_verification(const DeepVerificationResult &result);

  /// Generate smart test values for a parameter type.
  static std::vector<ParameterTest>
  generate_test_values(const std::string &param_name,
                       const std::string &type_hint);

private:
  SandboxManager &sandbox_;
  CausalModel *model_;

  /// Execute test code in the appropriate language sandbox.
  Observation run_test(const std::string &code, const std::string &language);

  /// Parse test output for structured results.
  void parse_results(const std::string &output, DeepVerificationResult &result);
};

} // namespace neaigon