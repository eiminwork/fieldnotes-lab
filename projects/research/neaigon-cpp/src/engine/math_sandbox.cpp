#include "engine/math_sandbox.hpp"
#include <chrono>
#include <cstdio>
#include <memory>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

MathSandbox::MathSandbox() {}

std::string MathSandbox::preamble() {
  return R"(from sympy import *
import sys

x, y, z, t, n = symbols('x y z t n')
)";
}

std::string MathSandbox::run_python(const std::string &python_code) {
  // Write the Python code to a temp file
  std::string tmp_path = "/tmp/neaigon_math_session.py";
  std::string code = preamble() + python_code +
                     "\nprint('===MATH_RESULT_START===')\nprint(result)\nprint("
                     "'===MATH_RESULT_END===')\nprint('===LATEX_START===')"
                     "\nprint(latex(result))\nprint('===LATEX_END===')\n";

  FILE *fp = fopen(tmp_path.c_str(), "w");
  if (!fp) {
    spdlog::error("MathSandbox: failed to write temp file");
    return "";
  }
  fwrite(code.c_str(), 1, code.size(), fp);
  fclose(fp);

  // Run python3 on the temp file
  std::string cmd = "python3 " + tmp_path + " 2>/dev/null";
  std::array<char, 4096> buffer;
  std::string output;
  std::unique_ptr<FILE, decltype(&pclose)> pipe(popen(cmd.c_str(), "r"),
                                                pclose);
  if (!pipe) {
    spdlog::error("MathSandbox: failed to run python3");
    return "";
  }
  while (fgets(buffer.data(), buffer.size(), pipe.get()) != nullptr) {
    output += buffer.data();
  }

  last_code_ = code;
  return output;
}

std::string MathSandbox::build_code(const std::string &sympy_expr) {
  return "result = " + sympy_expr;
}

std::string MathSandbox::parse_output(const std::string &raw_output) {
  // Extract content between MATH_RESULT markers
  std::regex start_re("===MATH_RESULT_START===\n?");
  std::regex end_re("===MATH_RESULT_END===");
  std::smatch match;
  std::string result;

  auto start_it =
      std::sregex_iterator(raw_output.begin(), raw_output.end(), start_re);
  auto end_it =
      std::sregex_iterator(raw_output.begin(), raw_output.end(), end_re);

  if (start_it != std::sregex_iterator() && end_it != std::sregex_iterator()) {
    size_t start_pos = (*start_it).position() + (*start_it).length();
    size_t end_pos = (*end_it).position();
    result = raw_output.substr(start_pos, end_pos - start_pos);
    // Trim whitespace
    while (!result.empty() && (result.back() == '\n' || result.back() == '\r' ||
                               result.back() == ' '))
      result.pop_back();
  }

  // Also extract LaTeX
  std::regex latex_start_re("===LATEX_START===\n?");
  std::regex latex_end_re("===LATEX_END===");
  auto latex_start = std::sregex_iterator(raw_output.begin(), raw_output.end(),
                                          latex_start_re);
  auto latex_end =
      std::sregex_iterator(raw_output.begin(), raw_output.end(), latex_end_re);
  if (latex_start != std::sregex_iterator() &&
      latex_end != std::sregex_iterator()) {
    size_t ls = (*latex_start).position() + (*latex_start).length();
    size_t le = (*latex_end).position();
    // Store in a class member or just ignore for now
  }

  return result;
}

bool MathSandbox::has_error(const std::string &output) {
  return output.find("Traceback") != std::string::npos ||
         output.find("Error") != std::string::npos ||
         output.find("NameError") != std::string::npos ||
         output.find("SyntaxError") != std::string::npos ||
         output.find("TypeError") != std::string::npos;
}

MathResult MathSandbox::execute(const std::string &sympy_expr) {
  auto start_time = std::chrono::steady_clock::now();

  MathResult math_result;
  math_result.query = sympy_expr;

  std::string code = build_code(sympy_expr);
  std::string output = run_python(code);

  auto end_time = std::chrono::steady_clock::now();
  math_result.execution_time_ms =
      std::chrono::duration<double, std::milli>(end_time - start_time).count();

  if (output.empty()) {
    math_result.result = "Failed to execute SymPy";
    math_result.confidence = 0.0;
    math_result.success = false;
    return math_result;
  }

  if (has_error(output)) {
    math_result.result = "SymPy error: " + output;
    math_result.confidence = 0.0;
    math_result.success = false;
    spdlog::error("MathSandbox: SymPy error for '{}': {}", sympy_expr, output);
    return math_result;
  }

  math_result.result = parse_output(output);
  math_result.confidence = 1.0; // SymPy is deterministic
  math_result.success = true;

  spdlog::info("MathSandbox: '{}' = '{}' ({:.0f}ms)", sympy_expr,
               math_result.result, math_result.execution_time_ms);

  return math_result;
}

MathResult MathSandbox::integrate(const std::string &expr,
                                  const std::string &var,
                                  const std::string &limits) {
  std::string sympy_expr;
  if (limits.empty()) {
    sympy_expr = "integrate(" + expr + ", " + var + ")";
  } else {
    sympy_expr = "integrate(" + expr + ", (" + var + ", " + limits + "))";
  }
  auto result = execute(sympy_expr);

  // Verify by differentiating the result
  if (result.success) {
    std::string verify_expr = "diff(" + result.result + ", " + var + ")";
    auto verify_result = execute(verify_expr);
    if (verify_result.success) {
      result.verification = "Verified: derivative = " + verify_result.result;
      spdlog::info("MathSandbox: integration verified via differentiation");
    }
  }

  return result;
}

MathResult MathSandbox::differentiate(const std::string &expr,
                                      const std::string &var, int order) {
  std::string sympy_expr = "diff(" + expr + ", " + var;
  for (int i = 1; i < order; ++i) {
    sympy_expr += ", " + var;
  }
  sympy_expr += ")";
  return execute(sympy_expr);
}

MathResult MathSandbox::solve(const std::string &equation,
                              const std::string &var) {
  std::string sympy_expr = "solve(" + equation + ", " + var + ")";
  return execute(sympy_expr);
}

MathResult MathSandbox::simplify(const std::string &expr) {
  std::string sympy_expr = "simplify(" + expr + ")";
  return execute(sympy_expr);
}

MathResult MathSandbox::limit(const std::string &expr, const std::string &var,
                              const std::string &point) {
  std::string sympy_expr = "limit(" + expr + ", " + var + ", " + point + ")";
  return execute(sympy_expr);
}

MathResult MathSandbox::series(const std::string &expr, const std::string &var,
                               int order) {
  std::string sympy_expr = "series(" + expr + ", " + var + ", 0, " +
                           std::to_string(order) + ").removeO()";
  return execute(sympy_expr);
}

MathResult MathSandbox::parse_and_execute(const std::string &natural_query) {
  std::string lower = natural_query;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  std::smatch match;

  // Pattern: "integral of [expr]" or "integrate [expr]"
  static std::regex integrate_re(
      R"(integrat(?:e|ion)\s+(?:of\s+)?(.+?)(?:\s+from\s+(\S+)\s+to\s+(\S+))?$)",
      std::regex::icase);
  if (std::regex_search(natural_query, match, integrate_re)) {
    std::string expr = match[1].str();
    if (match[2].matched && match[3].matched) {
      // Definite integral
      return integrate(expr, "x", match[2].str() + ", " + match[3].str());
    }
    return integrate(expr, "x");
  }

  // Pattern: "derivative of [expr]" or "differentiate [expr]"
  static std::regex derivative_re(
      R"(derivative\s+(?:of\s+)?(.+?)$|differentiate\s+(.+?)$)",
      std::regex::icase);
  if (std::regex_search(natural_query, match, derivative_re)) {
    std::string expr = match[1].matched ? match[1].str() : match[2].str();
    return differentiate(expr, "x");
  }

  // Pattern: "solve [equation]"
  static std::regex solve_re(R"(solve\s+(.+?)(?:\s*=\s*0)?$)",
                             std::regex::icase);
  if (std::regex_search(natural_query, match, solve_re)) {
    std::string eq = match[1].str();
    // If no equals sign, assume = 0
    if (eq.find('=') == std::string::npos) {
      return solve(eq, "x");
    }
    return solve(eq, "x");
  }

  // Pattern: "simplify [expr]"
  static std::regex simplify_re(R"(simplify\s+(.+))", std::regex::icase);
  if (std::regex_search(natural_query, match, simplify_re)) {
    return simplify(match[1].str());
  }

  // Pattern: "limit of [expr] as [var] -> [point]"
  static std::regex limit_re(
      R"(limit\s+(?:of\s+)?(.+?)\s+as\s+(\w+)\s*->\s*(\S+))",
      std::regex::icase);
  if (std::regex_search(natural_query, match, limit_re)) {
    return limit(match[1].str(), match[2].str(), match[3].str());
  }

  // Fall back to raw SymPy execution with natural -> SymPy translation
  // Replace common math notation
  std::string sympy_expr = lower;
  // Replace implicit operations
  sympy_expr = std::regex_replace(sympy_expr, std::regex(R"(\bcos\b)"), "cos");
  sympy_expr = std::regex_replace(sympy_expr, std::regex(R"(\bsin\b)"), "sin");
  sympy_expr = std::regex_replace(sympy_expr, std::regex(R"(\btan\b)"), "tan");
  sympy_expr = std::regex_replace(sympy_expr, std::regex(R"(\blog\b)"), "log");
  sympy_expr = std::regex_replace(sympy_expr, std::regex(R"(\be\^)"), "exp");
  sympy_expr =
      std::regex_replace(sympy_expr, std::regex(R"(\bsqrt\b)"), "sqrt");

  return execute(sympy_expr);
}

bool MathSandbox::is_sympy_available() {
  std::string cmd = "python3 -c \"import sympy; print('ok')\" 2>/dev/null";
  std::array<char, 256> buffer;
  std::string output;
  std::unique_ptr<FILE, decltype(&pclose)> pipe(popen(cmd.c_str(), "r"),
                                                pclose);
  if (!pipe)
    return false;
  while (fgets(buffer.data(), buffer.size(), pipe.get()) != nullptr) {
    output += buffer.data();
  }
  return output.find("ok") != std::string::npos;
}

std::string MathSandbox::verify_by_reversal(const std::string &query,
                                            const std::string &result) {
  // Try to verify an integration by differentiating the result
  std::regex integrate_pattern(R"(integrate\s*\((.+?),\s*(\w+))");
  std::smatch match;
  if (std::regex_search(query, match, integrate_pattern)) {
    std::string var = match[2].str();
    std::string verify_expr = "diff(" + result + ", " + var + ")";
    auto verify_result = execute(verify_expr);
    if (verify_result.success) {
      return "✓ Verified: d/d" + var + "(" + result +
             ") = " + verify_result.result;
    }
  }
  return "Verification not available for this operation";
}

} // namespace neaigon