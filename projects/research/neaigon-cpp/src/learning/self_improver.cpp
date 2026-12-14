#include "learning/self_improver.hpp"
#include <algorithm>
#include <chrono>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

SelfImprover::SelfImprover(CausalModel &model, PatternMemory &memory,
                           CodeAssembler &assembler, ErrorAnalyst &analyst,
                           SandboxManager &sandbox)
    : model_(model), memory_(memory), assembler_(assembler), analyst_(analyst),
      sandbox_(sandbox) {}

std::string SelfImprover::attempt_improvement(const CodeSpec &spec,
                                              const std::string &failing_source,
                                              const Observation &failure_obs,
                                              const std::string &test_case,
                                              const std::string &expected) {
  stats_.total_attempts++;
  spdlog::info("SelfImprover: attempting improvement for '{}' ({})", spec.name,
               spec.language);

  // Step 1: Analyze the error with ErrorAnalyst
  auto analysis = analyst_.analyze(spec.language, spec.name, failure_obs);

  // Step 2: Apply the fix
  std::string improved_source =
      apply_fix(failing_source, spec.language, analysis);

  if (improved_source.empty() || improved_source == failing_source) {
    spdlog::info("SelfImprover: no improvement generated for '{}'", spec.name);
    stats_.failed_attempts++;
    return "";
  }

  // Step 3: Verify the improved code compiles and passes tests
  CodeVerificationResult verification =
      verify_improvement(spec, improved_source);
  if (!verification.tests_passed) {
    spdlog::info("SelfImprover: improved code still failing for '{}'",
                 spec.name);
    stats_.failed_attempts++;
    return "";
  }

  // Step 4: Run regression tests against ALL previous improvements
  int regressions_passed = run_regression_tests();
  bool regression_ok = (regressions_passed > 0);

  // Step 5: Record the improvement
  ImprovementRecord record;
  record.original_spec = spec.raw_text;
  record.language = spec.language;
  record.original_source = failing_source;
  record.improved_source = improved_source;
  record.error_type = analysis.error_type;
  record.test_case = test_case;
  record.expected_vs_actual = expected;
  record.regression_passed = regression_ok;
  record.old_confidence = 0.0;
  record.new_confidence = verification.confidence;
  auto now = std::chrono::system_clock::now();
  auto time_t = std::chrono::system_clock::to_time_t(now);
  record.timestamp = std::ctime(&time_t);
  record.timestamp.pop_back(); // remove newline

  records_.push_back(record);

  // Step 6: Store in graph
  store_improvement(record);
  stats_.successful_improvements++;
  stats_.improvement_rate =
      static_cast<double>(stats_.successful_improvements) /
      stats_.total_attempts;

  // Track the fix pattern
  auto &fix_stats = fix_success_[analysis.error_type];
  fix_stats.first++;
  fix_stats.second++;

  spdlog::info(
      "SelfImprover: improvement successful for '{}' (confidence={:.1f}, "
      "regression={})",
      spec.name, verification.confidence, regression_ok);

  return improved_source;
}

int SelfImprover::run_regression_tests() {
  int passed = 0;
  for (const auto &record : records_) {
    if (record.improvement_stored) {
      bool ok = run_regression_test(record);
      if (ok) {
        passed++;
        stats_.regression_tests_passed++;
      } else {
        stats_.regression_tests_failed++;
      }
    }
  }
  return passed;
}

bool SelfImprover::run_regression_test(const ImprovementRecord &record) {
  // Parse the original spec from the record
  CodeSpec spec = assembler_.parse_spec(record.original_spec);
  // Run the improved code through verification
  CodeVerificationResult result =
      verify_improvement(spec, record.improved_source);
  return result.tests_passed;
}

void SelfImprover::store_improvement(const ImprovementRecord &record) {
  // Create an improvement node in the causal graph
  std::string node_id = "improvement:" + record.language + ":" +
                        record.original_spec.substr(0, 20);

  // Don't duplicate
  if (model_.has_node(node_id))
    return;

  model_.add_node(node_id, NodeType::ABSTRACT,
                  "Self-improvement: " + record.error_type + " for " +
                      record.original_spec,
                  true, false);

  // Edge: the failed pattern → improvement applied
  std::string pattern_node = "failure_pattern:" + record.error_type;
  if (!model_.has_node(pattern_node)) {
    model_.add_node(pattern_node, NodeType::ABSTRACT,
                    "Failure pattern: " + record.error_type, false, false);
  }
  model_.add_edge(node_id, pattern_node, "fixes", ProvenanceType::PATTERN_INFERRED);

  // Edge: improvement → language (for querying by language)
  std::string lang_node = "lang_" + record.language;
  if (model_.has_node(lang_node)) {
    model_.add_edge(node_id, lang_node, "improves", ProvenanceType::PATTERN_INFERRED);
  }

  // Update Beta distribution on the fix pattern
  // More successful fixes → higher alpha
  auto &fix_stats = fix_success_[record.error_type];
  if (record.regression_passed) {
    fix_stats.first++;
  }

  // Store as an episode
  Intent intent;
  intent.type = "self_improvement";
  intent.tool = record.language;
  intent.parameters = {record.error_type, record.original_spec};

  Episode episode;
  episode.intent = intent;
  episode.context = "self_improvement";
  episode.learning_delta = "improved:" + record.language + ":" +
                           record.error_type + ":" +
                           (record.regression_passed ? "pass" : "fail");
  memory_.store(episode);

  // Mark record as stored
  const_cast<ImprovementRecord &>(record).improvement_stored = true;

  spdlog::info("SelfImprover: stored improvement '{}'", node_id);
}

CodeVerificationResult
SelfImprover::verify_improvement(const CodeSpec &spec,
                                 const std::string &source) {
  // Create a new spec with the improved source
  CodeSpec verify_spec = spec;
  // Use the assembler's compile pipeline with custom source
  // We bypass generate() and directly pass the source
  CodeVerificationResult result;

  // Since assemble_and_verify generates its own source, we need to
  // inject our improved source and run only the verify steps.
  // For simplicity, we use the sandbox to compile and run.
  result.generated_source = source;

  std::string lang = spec.language;
  std::string file_basename = CodeAssembler::sanitize_name(
      spec.name.empty() ? "main" : spec.name, lang == "java");

  // Write source and compile
  std::string file_path;
  Action verify_action;
  verify_action.timeout_seconds = 30;

  if (lang == "java") {
    file_path = "/tmp/neaigon_improve/" + file_basename + ".java";
    // Write file
    FILE *fp = fopen(file_path.c_str(), "w");
    if (fp) {
      fwrite(source.c_str(), 1, source.size(), fp);
      fclose(fp);
    }
    Action compile_action;
    compile_action.command = "javac";
    compile_action.args = {file_path};
    compile_action.timeout_seconds = 30;
    Observation compile_obs = sandbox_.execute(compile_action);
    result.compile_output = compile_obs.stdout_str + compile_obs.stderr_str;
    result.compiled = (compile_obs.exit_code == 0);
    if (result.compiled) {
      verify_action.command = "java";
      verify_action.args = {"-cp", "/tmp/neaigon_improve", file_basename};
      Observation run_obs = sandbox_.execute(verify_action);
      result.test_output = run_obs.stdout_str + run_obs.stderr_str;
      result.tests_passed = (run_obs.exit_code == 0);
      result.confidence = result.tests_passed ? 0.8 : 0.3;
    }
  } else if (lang == "python") {
    file_path = "/tmp/neaigon_improve/" + file_basename + ".py";
    FILE *fp = fopen(file_path.c_str(), "w");
    if (fp) {
      fwrite(source.c_str(), 1, source.size(), fp);
      fclose(fp);
    }
    verify_action.command = "python3";
    verify_action.args = {file_path};
    Observation run_obs = sandbox_.execute(verify_action);
    result.compiled = true;
    result.test_output = run_obs.stdout_str + run_obs.stderr_str;
    result.tests_passed = (run_obs.exit_code == 0);
    result.confidence = result.tests_passed ? 0.8 : 0.3;
  } else if (lang == "cpp") {
    file_path = "/tmp/neaigon_improve/" + file_basename + ".cpp";
    FILE *fp = fopen(file_path.c_str(), "w");
    if (fp) {
      fwrite(source.c_str(), 1, source.size(), fp);
      fclose(fp);
    }
    Action compile_action;
    compile_action.command = "g++";
    compile_action.args = {"-std=c++20", file_path, "-o", file_path + ".out"};
    compile_action.timeout_seconds = 30;
    Observation compile_obs = sandbox_.execute(compile_action);
    result.compile_output = compile_obs.stdout_str + compile_obs.stderr_str;
    result.compiled = (compile_obs.exit_code == 0);
    if (result.compiled) {
      verify_action.command = file_path + ".out";
      verify_action.args = {};
      Observation run_obs = sandbox_.execute(verify_action);
      result.test_output = run_obs.stdout_str + run_obs.stderr_str;
      result.tests_passed = (run_obs.exit_code == 0);
      result.confidence = result.tests_passed ? 0.8 : 0.3;
    }
  } else if (lang == "node") {
    file_path = "/tmp/neaigon_improve/" + file_basename + ".js";
    FILE *fp = fopen(file_path.c_str(), "w");
    if (fp) {
      fwrite(source.c_str(), 1, source.size(), fp);
      fclose(fp);
    }
    verify_action.command = "node";
    verify_action.args = {file_path};
    Observation run_obs = sandbox_.execute(verify_action);
    result.compiled = true;
    result.test_output = run_obs.stdout_str + run_obs.stderr_str;
    result.tests_passed = (run_obs.exit_code == 0);
    result.confidence = result.tests_passed ? 0.8 : 0.3;
  }

  result.file_path = file_path;
  return result;
}

std::string
SelfImprover::apply_fix(const std::string &source, const std::string &language,
                        const ErrorAnalyst::ErrorAnalysis &analysis) {
  if (!analysis.should_retry || analysis.corrected_code.empty()) {
    // No fix available from ErrorAnalyst
    return source;
  }

  // Try to apply the fix inline
  std::string result = source;

  // First try the corrected_code from ErrorAnalyst directly
  if (analysis.corrected_code.find(language + " ") != std::string::npos ||
      analysis.corrected_code.find("fix") != std::string::npos) {
    // The corrected_code contains a fix suggestion
    spdlog::info("SelfImprover: applying fix: {}", analysis.fix_suggestion);
  }

  // Pattern-specific fixes
  if (analysis.error_type == "missing_include" && language == "cpp") {
    if (result.find("#include <") == std::string::npos) {
      result = "#include <iostream>\n#include <string>\n#include <vector>\n" +
               result;
    }
  } else if (analysis.error_type == "missing_import" && language == "python") {
    if (analysis.fix_suggestion.find("import") != std::string::npos) {
      result = analysis.fix_suggestion + "\n" + result;
    }
  } else if (analysis.error_type == "semicolon" && language == "java") {
    // Append semicolons to lines that need them
    std::string fixed;
    std::stringstream ss(result);
    std::string line;
    while (std::getline(ss, line)) {
      if (!line.empty() && line.back() != ';' && line.back() != '{' &&
          line.back() != '}' && line.find("//") == std::string::npos &&
          line.find("class") == std::string::npos &&
          line.find("import") == std::string::npos &&
          line.find("package") == std::string::npos &&
          line.find("static") == std::string::npos && line.back() != ')' &&
          line.back() != '(' && line.find("if ") == std::string::npos &&
          line.find("for ") == std::string::npos &&
          line.find("while ") == std::string::npos) {
        fixed += line + ";\n";
      } else {
        fixed += line + "\n";
      }
    }
    result = fixed;
  }

  return result;
}

std::vector<std::pair<std::string, int>>
SelfImprover::common_failure_patterns() const {
  std::vector<std::pair<std::string, int>> patterns;
  for (const auto &[pattern, count] : failure_patterns_) {
    patterns.emplace_back(pattern, count);
  }
  std::sort(patterns.begin(), patterns.end(),
            [](const auto &a, const auto &b) { return a.second > b.second; });
  return patterns;
}

std::vector<std::pair<std::string, double>>
SelfImprover::successful_fixes() const {
  std::vector<std::pair<std::string, double>> fixes;
  for (const auto &[pattern, stats] : fix_success_) {
    double rate = stats.second > 0
                      ? static_cast<double>(stats.first) / stats.second
                      : 0.0;
    fixes.emplace_back(pattern, rate);
  }
  std::sort(fixes.begin(), fixes.end(),
            [](const auto &a, const auto &b) { return a.second > b.second; });
  return fixes;
}

} // namespace neaigon