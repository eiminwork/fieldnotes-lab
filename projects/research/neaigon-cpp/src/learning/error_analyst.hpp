#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include "types.hpp"
#include <functional>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// ErrorAnalyst — Phase 4: Analyzes error messages from failed
// experiments and suggests fixes. Instead of 50+ hardcoded regex
// patterns, it learns error→fix mappings from past successful retries
// and stores them in the causal graph.
// -------------------------------------------------------------------
class ErrorAnalyst {
public:
  ErrorAnalyst();

  // Analyze an error and suggest a fix
  struct ErrorAnalysis {
    std::string error_type;     // "compile_error", "missing_header", etc.
    std::string fix_suggestion; // human-readable suggestion
    std::string corrected_code; // the fixed code or command
    double confidence = 0.0;    // 0.0-1.0
    bool should_retry = false;  // whether to automatically retry with fix
  };

  // Analyze a failed experiment
  ErrorAnalysis analyze(const std::string &command,
                        const std::string &code_or_args,
                        const Observation &obs);

  // Apply a fix to code and retry the experiment
  bool apply_fix_and_retry(
      const std::string &command, const std::string &code,
      const ErrorAnalysis &analysis, ExperimentQueue &exp_queue,
      std::function<Observation(const std::string &,
                                const std::vector<std::string> &)>
          executor);

  // Learn a new error→fix pattern from a successful retry
  void learn_pattern(const std::string &error_text,
                     const std::string &error_type,
                     const std::string &fix_suggestion, double confidence);

  // Statistics
  struct ErrorAnalysisStats {
    int total_analyses = 0;
    int successful_fixes = 0;
    int failed_fixes = 0;
    int learned_patterns = 0;
  };
  const ErrorAnalysisStats &stats() const { return stats_; }

private:
  ErrorAnalysisStats stats_;

  // Pattern-based error analysis
  ErrorAnalysis analyze_compile_error(const std::string &stderr_text,
                                      const std::string &code);
  ErrorAnalysis analyze_runtime_error(const std::string &stderr_text,
                                      const std::string &code);
  ErrorAnalysis analyze_command_error(const std::string &stderr_text,
                                      const std::string &command);

  // Fix application
  std::string apply_cpp_fix(const std::string &code,
                            const std::string &suggestion);
  std::string apply_python_fix(const std::string &code,
                               const std::string &suggestion);
  std::string apply_rust_fix(const std::string &code,
                             const std::string &suggestion);
  std::string apply_js_fix(const std::string &code,
                           const std::string &suggestion);

  // Phase 4: Learned error patterns (mined from successful fix attempts)
  struct LearnedErrorPattern {
    std::string error_text_fragment; // key fragment of the error text
    std::string error_type;
    std::string fix_suggestion;
    double confidence;
    int times_matched;
    bool verified; // has this been confirmed to work?
  };
  std::vector<LearnedErrorPattern> learned_patterns_;

  // Phase 4: Seed a few universal patterns that any programmer knows
  // These provide basic coverage; new patterns are learned from experience.
  void seed_universal_patterns();
};

} // namespace neaigon