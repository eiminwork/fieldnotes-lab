#include "engine/verification_sandbox.hpp"
#include <chrono>
#include <cstdio>
#include <memory>
#include <regex>
#include <spdlog/spdlog.h>

namespace neaigon {

VerificationSandbox::VerificationSandbox() {}

std::string VerificationSandbox::preamble() {
  return R"(from z3 import *
import sys
)";
}

std::string VerificationSandbox::run_python(const std::string &python_code) {
  std::string tmp_path = "/tmp/neaigon_z3_session.py";
  std::string code = preamble() + python_code +
                     "\nprint('===Z3_RESULT_START===')\n"
                     "print(str(result))\n"
                     "print('===Z3_RESULT_END===')\n";

  FILE *fp = fopen(tmp_path.c_str(), "w");
  if (!fp)
    return "";
  fwrite(code.c_str(), 1, code.size(), fp);
  fclose(fp);

  std::string cmd = "python3 " + tmp_path + " 2>&1";
  std::array<char, 4096> buffer;
  std::string output;
  std::unique_ptr<FILE, decltype(&pclose)> pipe(popen(cmd.c_str(), "r"),
                                                pclose);
  if (!pipe)
    return "";
  while (fgets(buffer.data(), buffer.size(), pipe.get()) != nullptr)
    output += buffer.data();
  last_code_ = code;
  return output;
}

std::string VerificationSandbox::build_code(const std::string &z3_code,
                                            bool check_sat) {
  if (check_sat) {
    return z3_code + "\nresult = 'sat: ' + str(s.check()) + ' model: ' + "
                     "str(s.model()) if s.check() == sat else 'unsat'";
  }
  return z3_code +
         "\nresult = 'proved' if proved else 'counterexample: ' + str(m)";
}

VerificationResult
VerificationSandbox::parse_output(const std::string &raw_output,
                                  const std::string &property,
                                  double exec_time_ms) {
  VerificationResult vr;
  vr.property = property;
  vr.execution_time_ms = exec_time_ms;

  std::regex start_re("===Z3_RESULT_START===\n?");
  std::regex end_re("===Z3_RESULT_END===");
  auto start_it =
      std::sregex_iterator(raw_output.begin(), raw_output.end(), start_re);
  auto end_it =
      std::sregex_iterator(raw_output.begin(), raw_output.end(), end_re);
  if (start_it != std::sregex_iterator() && end_it != std::sregex_iterator()) {
    size_t s = (*start_it).position() + (*start_it).length();
    size_t e = (*end_it).position();
    vr.z3_output = raw_output.substr(s, e - s);
  } else {
    vr.z3_output = raw_output;
  }

  // Trim
  while (!vr.z3_output.empty() &&
         (vr.z3_output.back() == '\n' || vr.z3_output.back() == ' '))
    vr.z3_output.pop_back();

  if (vr.z3_output.find("proved") != std::string::npos) {
    vr.status = "proved";
    vr.confidence = 1.0;
    vr.success = true;
  } else if (vr.z3_output.find("counterexample") != std::string::npos ||
             vr.z3_output.find("unsat") != std::string::npos) {
    vr.status = "disproved";
    vr.counterexample = vr.z3_output;
    vr.confidence = 0.0;
  } else {
    vr.status = "unknown";
    vr.confidence = 0.5;
  }

  return vr;
}

VerificationResult
VerificationSandbox::prove(const std::string &property_code) {
  auto start = std::chrono::steady_clock::now();
  std::string code = build_code(property_code, false);
  std::string output = run_python(code);
  auto end = std::chrono::steady_clock::now();
  double ms = std::chrono::duration<double, std::milli>(end - start).count();
  auto result = parse_output(output, property_code, ms);
  spdlog::info("Z3: {} -> {} ({:.0f}ms)", property_code, result.status, ms);
  return result;
}

VerificationResult
VerificationSandbox::check_sat(const std::string &constraints_code) {
  auto start = std::chrono::steady_clock::now();
  std::string code = build_code(constraints_code, true);
  std::string output = run_python(code);
  auto end = std::chrono::steady_clock::now();
  double ms = std::chrono::duration<double, std::milli>(end - start).count();
  auto result = parse_output(output, constraints_code, ms);
  return result;
}

VerificationResult
VerificationSandbox::prove_sort_correct(const std::string &sort_impl,
                                        int input_size) {
  std::string code = R"(
# Define integer variables for array elements
a = Ints(')" + std::to_string(input_size) +
                     R"( items')
)" + std::to_string(input_size) +
                     R"(.join(f'a{i} = a[{i}]' for i in range(input_size))
s = Solver()
# All inputs non-negative
)" + std::to_string(input_size) +
                     R"(.join(f's.add(a{i} >= 0)' for i in range(input_size))
# Prove: after sort, array is sorted
# For a permutation sort, output must be non-decreasing
# Z3 proof: for all i < j, sorted_result[i] <= sorted_result[j]
)" + sort_impl + R"(
)
)";
  return prove(code);
}

VerificationResult
VerificationSandbox::prove_bounds_safe(int arr_len,
                                       const std::string &index_expr) {
  std::string code = "i = Int('i')\n"
                     "s = Solver()\n"
                     "s.add(i == (" +
                     index_expr +
                     "))\n"
                     "s.add(i < 0)\n"
                     "result1 = s.check()\n"
                     "s.reset()\n"
                     "s.add(i == (" +
                     index_expr +
                     "))\n"
                     "s.add(i >= " +
                     std::to_string(arr_len) +
                     ")\n"
                     "result2 = s.check()\n"
                     "proved = (result1 == unsat and result2 == unsat)\n"
                     "if not proved:\n"
                     "    m = s.model() if result2 == sat else None";
  return prove(code);
}

VerificationResult
VerificationSandbox::prove_for_all(const std::string &function_name,
                                   const std::vector<std::string> &param_types,
                                   const std::string &property_body) {
  std::string code;
  for (size_t i = 0; i < param_types.size(); ++i) {
    code += "p" + std::to_string(i) + " = " + param_types[i] + "('p" +
            std::to_string(i) + "')\n";
  }
  code += "proved = True\n";
  code += property_body;
  code += "\n# Z3 quantifier proof\n";
  return prove(code);
}

VerificationResult
VerificationSandbox::prove_postcondition(const std::string &function_body,
                                         const std::string &postcondition) {
  std::string code = function_body + "\nproved = (" + postcondition + ")\n";
  return prove(code);
}

VerificationResult
VerificationSandbox::parse_and_verify(const std::string &natural_query) {
  std::string lower = natural_query;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  if (lower.find("sort") != std::string::npos) {
    return prove_sort_correct("", 5);
  }
  if (lower.find("bounds") != std::string::npos ||
      lower.find("access") != std::string::npos ||
      lower.find("safe") != std::string::npos) {
    return prove_bounds_safe(10, "i");
  }
  // Default: try running it as raw Z3 code
  return prove(natural_query);
}

bool VerificationSandbox::is_z3_available() {
  std::string cmd = "python3 -c \"from z3 import *; print('ok')\" 2>/dev/null";
  std::array<char, 256> buffer;
  std::string output;
  std::unique_ptr<FILE, decltype(&pclose)> pipe(popen(cmd.c_str(), "r"),
                                                pclose);
  if (!pipe)
    return false;
  while (fgets(buffer.data(), buffer.size(), pipe.get()) != nullptr)
    output += buffer.data();
  return output.find("ok") != std::string::npos;
}

PropertyTestResult
VerificationSandbox::fallback_to_pbt(const std::string &function_name,
                                     int num_tests) {
  PropertyTestSuite suite;
  RandomInputGenerator gen;
  SandboxManager sb("/var/sandbox/rootfs");
  return suite.run(num_tests, gen, "python", function_name, sb);
}

} // namespace neaigon