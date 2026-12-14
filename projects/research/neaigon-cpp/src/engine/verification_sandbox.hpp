#pragma once

#include "learning/property_test.hpp"
#include "types.hpp"
#include <functional>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// VerificationResult — result of a formal program verification via Z3.
// Z3 is deterministic, so confidence is 1.0 when solved.
// -------------------------------------------------------------------
struct VerificationResult {
  std::string property;  // What was being proved (e.g., "sort returns sorted")
  std::string status;    // "proved", "disproved", "unknown", "timeout"
  std::string z3_output; // Raw Z3 output
  std::string counterexample; // If disproved, a counterexample
  double confidence = 0.0;    // 1.0 if proved, 0.0 if disproved/unknown
  bool success = false;
  double execution_time_ms = 0.0;
};

// -------------------------------------------------------------------
// VerificationSandbox — wraps Z3 SMT solver for formal program
// verification. Supports:
//   - Prove sort function always returns sorted output
//   - Prove array access is always within bounds
//   - Prove function terminates for all inputs
//   - Prove SQL queries can't cause injection
//   - Prove integer arithmetic doesn't overflow
//
// Z3 uses Satisfiability Modulo Theories (SMT) to either prove a
// property for ALL possible inputs, or find a counterexample.
// This is strictly more powerful than testing — it covers the
// entire input space, not just sampled inputs.
// -------------------------------------------------------------------
class VerificationSandbox {
public:
  VerificationSandbox();

  // Prove a property using Z3
  // property_code: a Python string containing Z3 code that:
  //   1. Defines variables with Ints/Bools/...
  //   2. Adds constraints (And, Or, Implies, ...)
  //   3. Calls prove() on the goal
  VerificationResult prove(const std::string &property_code);

  // Check satisfiability — does there exist ANY input satisfying all
  // constraints?
  VerificationResult check_sat(const std::string &constraints_code);

  // High-level verification helpers

  // Prove: for a function f(x,y,...), property P holds for ALL inputs
  VerificationResult prove_for_all(const std::string &function_name,
                                   const std::vector<std::string> &param_types,
                                   const std::string &property_body);

  // Prove that an array access is always within bounds
  // arr_len: the length of the array
  // index_expr: the expression used to index (must be >= 0 and < arr_len)
  VerificationResult prove_bounds_safe(int arr_len,
                                       const std::string &index_expr);

  // Prove that a sort function returns a sorted permutation
  VerificationResult prove_sort_correct(const std::string &sort_implementation,
                                        int input_size = 5);

  // Prove that a function's return value satisfies a postcondition
  VerificationResult prove_postcondition(const std::string &function_body,
                                         const std::string &postcondition);

  // Parse a natural language verification request
  // "prove that sort returns sorted" → prove_sort_correct(...)
  // "prove array access safe" → prove_bounds_safe(...)
  VerificationResult parse_and_verify(const std::string &natural_query);

  // Check if Z3 is available on the system
  static bool is_z3_available();

  // Get the last Z3 session source code
  std::string last_session_code() const { return last_code_; }

  // Run property-based tests as a fallback when Z3 can't prove
  PropertyTestResult fallback_to_pbt(const std::string &function_name,
                                     int num_tests = 100);

private:
  std::string last_code_;

  // Build the Python/Z3 code for a given operation
  std::string build_code(const std::string &z3_code, bool check_sat = false);

  // Parse Z3 text output
  // Returns: status = "proved", "disproved", "unknown"
  VerificationResult parse_output(const std::string &raw_output,
                                  const std::string &property,
                                  double exec_time_ms);

  // Run python3 with the given script, return stdout
  std::string run_python(const std::string &python_code);

  // Z3 preamble
  static std::string preamble();
};

} // namespace neaigon