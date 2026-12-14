#pragma once

#include "types.hpp"
#include <functional>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// MathResult — the result of a symbolic math computation via SymPy.
// SymPy is deterministic, so confidence is 1.0 when Python succeeds.
// -------------------------------------------------------------------
struct MathResult {
  std::string query;        // Original query (e.g., "integrate(cos(x), x)")
  std::string result;       // SymPy output (e.g., "sin(x)")
  std::string latex;        // LaTeX representation for web UI rendering
  std::string verification; // Verification via differentiation
  double confidence = 0.0;  // 1.0 if SymPy succeeded, 0.0 otherwise
  bool success = false;
  double execution_time_ms = 0.0;
};

// -------------------------------------------------------------------
// MathSandbox — wraps SymPy in a Python sandbox for verified symbolic
// mathematics. Supports:
//   - Integration (indefinite + definite)
//   - Differentiation
//   - Equation solving
//   - Simplification
//   - Limit computation
//   - Series expansion
//
// Every result is verified (e.g., integrate then differentiate to check)
// before being returned with confidence=1.0.
// -------------------------------------------------------------------
class MathSandbox {
public:
  MathSandbox();

  // Execute a SymPy expression string directly
  MathResult execute(const std::string &sympy_expr);

  // High-level math queries
  MathResult integrate(const std::string &expr, const std::string &var,
                       const std::string &limits = "");
  MathResult differentiate(const std::string &expr, const std::string &var,
                           int order = 1);
  MathResult solve(const std::string &equation, const std::string &var);
  MathResult simplify(const std::string &expr);
  MathResult limit(const std::string &expr, const std::string &var,
                   const std::string &point);
  MathResult series(const std::string &expr, const std::string &var,
                    int order = 6);

  // Parse a natural language math query
  // "integral of cos(x)" → integrate(cos(x), x)
  // "derivative of x^3" → diff(x**3, x)
  // "solve x^2 - 4 = 0" → solve(x**2 - 4, x)
  MathResult parse_and_execute(const std::string &natural_query);

  // Check if SymPy is available on the system
  static bool is_sympy_available();

  // Verify a result by computing the reverse operation
  // (e.g., differentiate the integral result and compare)
  std::string verify_by_reversal(const std::string &query,
                                 const std::string &result);

  // Get the last SymPy session source code (for debugging)
  std::string last_session_code() const { return last_code_; }

private:
  std::string last_code_;

  // Build the Python/SymPy code for a given operation
  std::string build_code(const std::string &sympy_expr);

  // Parse SymPy text output to extract result
  // Removes SymPy formatting, keeps the mathematical expression
  std::string parse_output(const std::string &raw_output);

  // Check if the output contains an error
  bool has_error(const std::string &output);

  // Run python3 with the given script, return stdout
  std::string run_python(const std::string &python_code);

  // Common symbols to pre-import
  static std::string preamble();
};

} // namespace neaigon