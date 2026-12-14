#include "benchmark_suite.hpp"
#include <iostream>

int main() {
  neaigon::BenchmarkRunner runner;
  runner.add_case("How do I create a directory?", "mkdir");
  runner.add_case("List files in a directory", "ls");
  runner.add_case("How do I copy a file?", "cp");
  runner.add_case("Remove a file", "rm");
  runner.add_case("Find text inside files", "grep");
  runner.add_case("Show current working directory", "pwd");
  runner.add_case("Change directory", "cd");
  runner.add_case("Concatenate and print files", "cat");
  runner.add_case("Count lines in a file", "wc");
  runner.add_case("Sort lines of text", "sort");
  runner.add_case("Remove duplicate lines", "uniq");
  runner.add_case("Print first lines of a file", "head");
  runner.add_case("Print last lines of a file", "tail");
  runner.add_case("Search for a pattern recursively", "grep");
  runner.add_case("Create an empty file", "touch");
  runner.add_case("Print environment variables", "env");
  runner.add_case("Check file type", "file");
  runner.add_case("Compare two files", "diff");
  runner.add_case("Change file permissions", "chmod");
  runner.add_case("Show disk usage", "du");

  std::cout << "\n=== Benchmark Suite (" << runner.total_cases() << " cases) ===\n\n";
  auto results = runner.run_all();
  size_t passed = 0;
  double total_latency = 0.0;
  for (const auto &r : results) {
    std::cout << (r.passed ? "PASS" : "FAIL") << " | "
              << r.latency_ms << " ms | " << r.question << "\n";
    if (!r.answer_snippet.empty()) {
      std::cout << "      -> " << r.answer_snippet << "\n";
    }
    if (r.passed) ++passed;
    total_latency += r.latency_ms;
  }
  std::cout << "\n--- Summary ---\n";
  std::cout << "Passed: " << passed << "/" << results.size() << "\n";
  std::cout << "Avg latency: " << (total_latency / results.size()) << " ms\n";
  return 0;
}
