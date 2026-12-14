#include "learning/error_analyst.hpp"
#include <algorithm>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

ErrorAnalyst::ErrorAnalyst() {
  seed_universal_patterns();
  spdlog::info("ErrorAnalyst: initialized with {} universal patterns, will "
               "learn more from experience",
               learned_patterns_.size());

  // Log the old stats about "50+ hardcoded patterns" — those are gone.
  // Now we have ~10 universal patterns + infinite learned patterns.
}

void ErrorAnalyst::seed_universal_patterns() {
  // Phase 4: Replace 50+ hardcoded regex patterns with ~10 universal
  // patterns that provide basic coverage. New patterns are learned
  // dynamically via learn_pattern() as the engine encounters and fixes
  // new error types.

  // These universal patterns cover the most common errors across all
  // languages. They are keyword-based, not regex-based, making them
  // simpler and more maintainable.

  // C++/Java/C family universal patterns
  learned_patterns_.push_back(
      {"not declared", "undeclared_identifier",
       "Include the appropriate header or declare the identifier before use",
       0.6, 0, false});
  learned_patterns_.push_back({"no such file", "file_not_found",
                               "Check the file path and ensure it exists", 0.8,
                               0, false});
  learned_patterns_.push_back({"undefined reference", "linker_error",
                               "Link the required library or object file", 0.7,
                               0, false});
  learned_patterns_.push_back({"permission denied", "permission_error",
                               "Use sudo or change file permissions with chmod",
                               0.8, 0, false});

  // Python universal patterns
  learned_patterns_.push_back(
      {"module not found", "missing_module",
       "Install the module with pip install or npm install", 0.8, 0, false});
  learned_patterns_.push_back({"syntaxerror", "syntax_error",
                               "Check the syntax around the indicated line",
                               0.7, 0, false});

  // Command universal patterns
  learned_patterns_.push_back(
      {"command not found", "command_not_found",
       "Install the command with apt/pip/npm/cargo or check PATH", 0.9, 0,
       false});
  learned_patterns_.push_back({"missing operand", "missing_argument",
                               "Provide the required argument to the command",
                               0.9, 0, false});
  learned_patterns_.push_back({"unrecognized option", "unknown_option",
                               "Check the available options with --help", 0.8,
                               0, false});
}

void ErrorAnalyst::learn_pattern(const std::string &error_text,
                                 const std::string &error_type,
                                 const std::string &fix_suggestion,
                                 double confidence) {
  // Extract a key fragment from the error text
  std::string fragment;
  if (error_text.size() > 80) {
    // Use first meaningful line
    std::stringstream ss(error_text);
    std::string line;
    while (std::getline(ss, line)) {
      std::string lower = line;
      std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
      // Skip common prefixes
      if (lower.find("error:") == 0 || lower.find("warning:") == 0) {
        fragment = line.substr(0, 80);
        break;
      }
    }
    if (fragment.empty()) {
      fragment = error_text.substr(0, 80);
    }
  } else {
    fragment = error_text;
  }

  // Check if we already have a similar pattern
  std::string fragment_lower = fragment;
  std::transform(fragment_lower.begin(), fragment_lower.end(),
                 fragment_lower.begin(), ::tolower);

  for (auto &pattern : learned_patterns_) {
    std::string pat_lower = pattern.error_text_fragment;
    std::transform(pat_lower.begin(), pat_lower.end(), pat_lower.begin(),
                   ::tolower);
    if (fragment_lower.find(pat_lower) != std::string::npos ||
        pat_lower.find(fragment_lower) != std::string::npos) {
      // Update existing pattern
      pattern.confidence = (pattern.confidence + confidence) / 2.0;
      pattern.times_matched++;
      if (confidence > 0.7)
        pattern.verified = true;
      spdlog::info("ErrorAnalyst: updated pattern '{}' (confidence={:.1f}, "
                   "matches={})",
                   pattern.error_type, pattern.confidence,
                   pattern.times_matched);
      return;
    }
  }

  // Add new learned pattern
  LearnedErrorPattern pattern;
  pattern.error_text_fragment = fragment;
  pattern.error_type = error_type;
  pattern.fix_suggestion = fix_suggestion;
  pattern.confidence = confidence;
  pattern.times_matched = 1;
  pattern.verified = (confidence > 0.7);
  learned_patterns_.push_back(pattern);
  stats_.learned_patterns = learned_patterns_.size();

  spdlog::info("ErrorAnalyst: LEARNED new error pattern '{}' -> '{}' "
               "(confidence={:.1f})",
               error_type, fix_suggestion, confidence);
}

ErrorAnalyst::ErrorAnalysis
ErrorAnalyst::analyze(const std::string &command,
                      const std::string &code_or_args, const Observation &obs) {
  stats_.total_analyses++;

  // First check learned patterns (including universal seeds)
  std::string combined = obs.stderr_str + " " + obs.stdout_str;
  std::string combined_lower = combined;
  std::transform(combined_lower.begin(), combined_lower.end(),
                 combined_lower.begin(), ::tolower);

  // Sort learned patterns by confidence (highest first)
  std::vector<LearnedErrorPattern> sorted = learned_patterns_;
  std::sort(sorted.begin(), sorted.end(),
            [](const LearnedErrorPattern &a, const LearnedErrorPattern &b) {
              return a.confidence > b.confidence;
            });

  for (const auto &pattern : sorted) {
    std::string pat_lower = pattern.error_text_fragment;
    std::transform(pat_lower.begin(), pat_lower.end(), pat_lower.begin(),
                   ::tolower);
    if (combined_lower.find(pat_lower) != std::string::npos) {
      spdlog::info("ErrorAnalyst: matched learned pattern '{}' -> '{}'",
                   pattern.error_type, pattern.fix_suggestion);
      ErrorAnalysis result;
      result.error_type = pattern.error_type;
      result.fix_suggestion = pattern.fix_suggestion;
      result.confidence = pattern.confidence;
      result.should_retry = true;
      return result;
    }
  }

  // Fall through to language-specific analysis if no pattern matched
  if (command.find("g++") != std::string::npos ||
      command.find("clang++") != std::string::npos ||
      command.find("c++") != std::string::npos) {
    return analyze_compile_error(obs.stderr_str, code_or_args);
  }
  if (command.find("python") != std::string::npos) {
    return analyze_runtime_error(obs.stderr_str, code_or_args);
  }
  if (command.find("rustc") != std::string::npos ||
      command.find("cargo") != std::string::npos) {
    return analyze_compile_error(obs.stderr_str, code_or_args);
  }
  if (command.find("node") != std::string::npos) {
    return analyze_runtime_error(obs.stderr_str, code_or_args);
  }

  return analyze_command_error(obs.stderr_str, command);
}

ErrorAnalyst::ErrorAnalysis
ErrorAnalyst::analyze_compile_error(const std::string &stderr_text,
                                    const std::string &code) {
  ErrorAnalysis result;
  result.error_type = "compile_error";
  result.confidence = 0.3;

  std::string lower = stderr_text;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Phase 4: Minimal keyword-based fallback for language-specific analysis
  // These are simple substring checks, not 50+ regex patterns.
  if (lower.find("was not declared") != std::string::npos ||
      lower.find("undeclared") != std::string::npos) {
    result.error_type = "undeclared_identifier";
    result.fix_suggestion =
        "Include the appropriate header or declare the identifier before use";
    result.confidence = 0.6;
    result.should_retry = true;
  } else if (lower.find("no member named") != std::string::npos) {
    result.error_type = "missing_member";
    result.fix_suggestion = "The type does not have this member";
    result.confidence = 0.6;
    result.should_retry = true;
  } else if (lower.find("expected") != std::string::npos &&
             (lower.find(";") != std::string::npos ||
              lower.find("semicolon") != std::string::npos)) {
    result.error_type = "missing_semicolon";
    result.fix_suggestion = "Add a semicolon at the end of the statement";
    result.confidence = 0.7;
    result.should_retry = true;
    result.corrected_code = apply_cpp_fix(code, "semicolon");
  } else if (lower.find("redefinition") != std::string::npos) {
    result.error_type = "redefinition_error";
    result.fix_suggestion = "Remove the duplicate definition";
    result.confidence = 0.7;
    result.should_retry = false;
  } else if (lower.find("cannot convert") != std::string::npos) {
    result.error_type = "type_mismatch";
    result.fix_suggestion = "Use an explicit cast or match the types";
    result.confidence = 0.5;
    result.should_retry = false;
  }

  return result;
}

ErrorAnalyst::ErrorAnalysis
ErrorAnalyst::analyze_runtime_error(const std::string &stderr_text,
                                    const std::string &code) {
  ErrorAnalysis result;
  result.error_type = "runtime_error";
  result.confidence = 0.3;

  std::string lower = stderr_text;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Phase 4: Minimal keyword-based fallback
  if (lower.find("nameerror") != std::string::npos) {
    result.error_type = "undefined_variable";
    result.fix_suggestion = "Define the variable before using it";
    result.confidence = 0.7;
    result.should_retry = false;
  } else if (lower.find("modulenotfound") != std::string::npos ||
             lower.find("importerror") != std::string::npos) {
    result.error_type = "missing_module";
    result.fix_suggestion = "Install the module with pip install";
    result.confidence = 0.8;
    result.should_retry = false;
  } else if (lower.find("typeerror") != std::string::npos) {
    result.error_type = "type_error";
    result.fix_suggestion = "Check the function signature and types";
    result.confidence = 0.6;
    result.should_retry = false;
  } else if (lower.find("referenceerror") != std::string::npos) {
    result.error_type = "undefined_variable";
    result.fix_suggestion =
        "Declare the variable, check spelling, or import the module";
    result.confidence = 0.7;
    result.should_retry = false;
  }

  return result;
}

ErrorAnalyst::ErrorAnalysis
ErrorAnalyst::analyze_command_error(const std::string &stderr_text,
                                    const std::string &command) {
  ErrorAnalysis result;
  result.error_type = "command_error";
  result.confidence = 0.3;

  // Phase 4: Already handled by universal patterns above
  // This is the final fallback.
  return result;
}

// --- Fix application methods ---

std::string ErrorAnalyst::apply_cpp_fix(const std::string &code,
                                        const std::string &suggestion) {
  if (suggestion.find("Include") != std::string::npos ||
      suggestion.find("include") != std::string::npos) {
    std::string fixed = "#include <iostream>\n" + code;
    return fixed;
  }
  if (suggestion.find("semicolon") != std::string::npos) {
    std::stringstream ss(code);
    std::string line;
    std::string fixed;
    while (std::getline(ss, line)) {
      if (!line.empty() && line.back() != ';' && line.back() != '}' &&
          line.back() != '{' && line.find("//") == std::string::npos &&
          line.find("include") == std::string::npos) {
        line += ";";
      }
      fixed += line + "\n";
    }
    return fixed;
  }
  return code;
}

std::string ErrorAnalyst::apply_python_fix(const std::string &code,
                                           const std::string &suggestion) {
  return code;
}

std::string ErrorAnalyst::apply_rust_fix(const std::string &code,
                                         const std::string &suggestion) {
  return code;
}

std::string ErrorAnalyst::apply_js_fix(const std::string &code,
                                       const std::string &suggestion) {
  return code;
}

bool ErrorAnalyst::apply_fix_and_retry(
    const std::string &command, const std::string &code,
    const ErrorAnalysis &analysis, ExperimentQueue &exp_queue,
    std::function<Observation(const std::string &,
                              const std::vector<std::string> &)>
        executor) {
  if (!analysis.should_retry || analysis.corrected_code.empty()) {
    return false;
  }

  spdlog::info("ErrorAnalyst: retrying with fix for '{}'", command);

  // If fix succeeds, learn the pattern for future
  Action retry_action;
  retry_action.command = command;
  retry_action.args = {analysis.corrected_code};
  retry_action.timeout_seconds = 10;
  Observation retry_obs = executor(command, {analysis.corrected_code});

  if (retry_obs.exit_code == 0) {
    // Phase 4: Learn from successful fix
    learn_pattern(command + " error", analysis.error_type,
                  analysis.fix_suggestion, analysis.confidence);
    stats_.successful_fixes++;
    return true;
  }

  stats_.failed_fixes++;
  return false;
}

} // namespace neaigon