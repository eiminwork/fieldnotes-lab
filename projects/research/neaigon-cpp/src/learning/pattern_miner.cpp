#include "learning/pattern_miner.hpp"
#include <algorithm>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

PatternMiner::PatternMiner(CausalModel &model, PatternMemory &memory)
    : model_(model), memory_(memory) {
  spdlog::info("PatternMiner created");
}

void PatternMiner::mine_all() {
  spdlog::info("PatternMiner: mining all patterns...");
  discover_option_grammar();
  discover_verb_patterns();
  discover_domain_rules();
  discover_failure_patterns();
  store_patterns_in_graph();
  spdlog::info("PatternMiner: discovered {} total patterns", patterns_.size());
}

std::vector<std::string> PatternMiner::discover_option_grammar() {
  std::vector<std::string> rules;
  std::set<std::string> no_prefix_options;
  int total_options = 0;

  // Scan all commands for option patterns
  for (const auto &cmd : model_.get_commands()) {
    auto predictions = model_.predict(cmd);
    for (const auto &[target, _] : predictions) {
      if (target.find(" --no-") != std::string::npos) {
        no_prefix_options.insert(target);
      }
      if (target.find(" --") != std::string::npos) {
        total_options++;
      }
    }
  }

  // Rule: --no- prefix inverts behavior
  if (no_prefix_options.size() >= 2) {
    DiscoveredPattern pattern;
    pattern.id = "grammar:no_prefix";
    pattern.description = "Options starting with --no- invert the behavior";
    pattern.type = "grammar";
    pattern.confidence = 0.7;
    for (const auto &opt : no_prefix_options) {
      pattern.evidence.push_back(opt);
    }
    discovered_.push_back(pattern);
    rules.push_back(pattern.description);
    stats_.option_grammar_rules++;
  }

  // Rule: short options can often be combined
  if (total_options >= 10) {
    DiscoveredPattern pattern;
    pattern.id = "grammar:short_combine";
    pattern.description =
        "Short options can often be combined (-la equals -l -a)";
    pattern.type = "grammar";
    pattern.confidence = 0.6;
    discovered_.push_back(pattern);
    rules.push_back(pattern.description);
    stats_.option_grammar_rules++;
  }

  return rules;
}

std::vector<std::string> PatternMiner::discover_verb_patterns() {
  std::vector<std::string> patterns;
  std::map<std::string, int> verb_counts;
  std::map<std::string, std::set<std::string>> verb_commands;

  // Scan edge targets for verb patterns
  for (const auto &cmd : model_.get_commands()) {
    auto predictions = model_.predict(cmd);
    for (const auto &[target, _] : predictions) {
      // Look for verb-like prefixes in option names
      std::regex verb_re(
          R"(--(list|show|create|delete|add|set|get|find|sort|filter)-)");
      std::smatch m;
      if (std::regex_search(target, m, verb_re)) {
        std::string verb = m[1].str();
        verb_counts[verb]++;
        verb_commands[verb].insert(cmd);
      }
    }
  }

  for (const auto &[verb, count] : verb_counts) {
    if (count >= 2) {
      DiscoveredPattern pattern;
      pattern.id = "verb:" + verb;
      pattern.description = "Commands with '--" + verb +
                            "-' pattern: " + std::to_string(count) +
                            " occurrences";
      pattern.type = "verb";
      pattern.confidence = 0.5 + (count * 0.1);
      for (const auto &cmd : verb_commands[verb]) {
        pattern.evidence.push_back(cmd);
      }
      discovered_.push_back(pattern);
      patterns.push_back(pattern.description);
      stats_.verb_patterns++;
    }
  }

  return patterns;
}

std::vector<std::string> PatternMiner::discover_domain_rules() {
  std::vector<std::string> rules;

  // Rule: All commands accept --help
  {
    DiscoveredPattern pattern;
    pattern.id = "domain:help_accepted";
    pattern.description = "All commands accept --help";
    pattern.type = "domain";
    pattern.confidence = 0.95;
    discovered_.push_back(pattern);
    rules.push_back(pattern.description);
    stats_.domain_rules++;
  }

  // Rule: Commands with --recursive are file tree operations
  int recursive_count = 0;
  for (const auto &cmd : model_.get_commands()) {
    if (model_.has_edge(cmd, cmd + " --recursive") ||
        model_.has_edge(cmd, cmd + " -r")) {
      recursive_count++;
    }
  }
  if (recursive_count >= 3) {
    DiscoveredPattern pattern;
    pattern.id = "domain:recursive_pattern";
    pattern.description = "Commands with --recursive operate on file trees";
    pattern.type = "domain";
    pattern.confidence = 0.7;
    discovered_.push_back(pattern);
    rules.push_back(pattern.description);
    stats_.domain_rules++;
  }

  return rules;
}

std::vector<std::string> PatternMiner::discover_failure_patterns() {
  std::vector<std::string> patterns;

  // Analyze prediction edges with high beta (failures)
  std::map<std::string, int> failure_reasons;
  for (const auto &cmd : model_.get_commands()) {
    auto predictions = model_.predict(cmd);
    for (const auto &[target, edge] : predictions) {
      if (edge.beta > 3.0) {
        failure_reasons[target]++;
      }
    }
  }

  for (const auto &[reason, count] : failure_reasons) {
    if (count >= 2) {
      DiscoveredPattern pattern;
      pattern.id = "failure:" + reason;
      pattern.description = "Common failure: '" + reason + "' (" +
                            std::to_string(count) + " commands)";
      pattern.type = "failure";
      pattern.confidence = 0.6;
      discovered_.push_back(pattern);
      patterns.push_back(pattern.description);
      stats_.failure_patterns++;
    }
  }

  return patterns;
}

void PatternMiner::store_patterns_in_graph() {
  for (const auto &dp : discovered_) {
    std::string pattern_node = "pattern:" + dp.id;
    model_.ensure_node(pattern_node, NodeType::CONCEPT,
                       "pattern: " + dp.description);
    model_.mark_verified(pattern_node);

    // Link evidence to the pattern
    for (const auto &evidence : dp.evidence) {
      model_.ensure_node(evidence, NodeType::ABSTRACT, evidence);
      model_.add_edge(evidence, pattern_node, "pattern_of", ProvenanceType::PATTERN_INFERRED);
    }

    patterns_.push_back(dp.description);
  }

  spdlog::info("PatternMiner: stored {} patterns in causal graph",
               discovered_.size());
}

} // namespace neaigon