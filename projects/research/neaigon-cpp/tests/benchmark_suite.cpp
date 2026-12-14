#include "benchmark_suite.hpp"
#include "engine/cognitive_loop.hpp"
#include "types.hpp"
#include <algorithm>
#include <cctype>
#include <iostream>
#include <thread>

namespace neaigon {

void BenchmarkRunner::add_case(const std::string &question,
                               const std::string &expected_keyword) {
  cases_.push_back({question, expected_keyword});
}

static std::string to_lower(std::string s) {
  std::transform(s.begin(), s.end(), s.begin(), [](unsigned char c) { return std::tolower(c); });
  return s;
}

std::vector<BenchmarkResult> BenchmarkRunner::run_all() {
  std::vector<BenchmarkResult> results;
  results.reserve(cases_.size());

  CognitiveEngine engine(true, EngineConfig{});
  engine.init("", ":memory:");

  for (const auto &c : cases_) {
    BenchmarkResult r;
    r.question = c.question;
    r.expected_keyword = c.expected_keyword;

    auto t0 = std::chrono::steady_clock::now();
    KnowledgeAnswer ans = engine.answer_from_knowledge(
        KnowledgeQuery{"", c.question, ""});
    auto t1 = std::chrono::steady_clock::now();

    r.latency_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();
    r.answer_snippet = ans.command.empty() ? ans.explanation : ans.command;

    if (!r.answer_snippet.empty()) {
      std::string lower_ans = to_lower(r.answer_snippet);
      std::string lower_kw = to_lower(c.expected_keyword);
      r.passed = lower_ans.find(lower_kw) != std::string::npos;
    }
    results.push_back(r);
  }
  return results;
}

} // namespace neaigon
