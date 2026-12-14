#pragma once

#include <chrono>
#include <string>
#include <vector>

namespace neaigon {

struct BenchmarkResult {
  std::string question;
  std::string expected_keyword;
  bool passed = false;
  double latency_ms = 0.0;
  std::string answer_snippet;
};

class BenchmarkRunner {
 public:
  BenchmarkRunner() = default;

  void add_case(const std::string &question, const std::string &expected_keyword);
  std::vector<BenchmarkResult> run_all();

  size_t total_cases() const { return cases_.size(); }

 private:
  struct Case {
    std::string question;
    std::string expected_keyword;
  };

  std::vector<Case> cases_;
};

} // namespace neaigon
