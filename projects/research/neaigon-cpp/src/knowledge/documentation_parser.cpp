#include "documentation_parser.hpp"
#include <algorithm>
#include <cctype>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>
#include <utility>

namespace neaigon {

DocumentationParser::DocumentationParser()
    : option_re_(R"((-\w)\s*,\s*(--[\w-]+(?:\s+[\w<>|]+)?))"),
      solo_long_re_(R"(^(  )?(--[\w-]+(?:=[\w<>|]+)?)(?:\s+([\w<>|]+))?\s+)"),
      usage_re_(R"(usage:\s+(\S+)\s*(.*))", std::regex::icase),
      description_re_(R"(^(\w[\w\s-]+)(?:\.)?$)"),
      man_option_re_(R"(\s*(-\w)\s+(--[\w-]+)\s+([\w<>|]+)?\s*(.*))") {
  spdlog::info("DocumentationParser created");
}

CommandDoc DocumentationParser::parse_help(const std::string &command,
                                           const std::string &help_text) {
  CommandDoc doc;
  doc.command = command;

  std::stringstream ss(help_text);
  std::string line;

  while (std::getline(ss, line)) {
    std::smatch match;

    // Extract usage line
    if (std::regex_search(line, match, usage_re_)) {
      // Extract "FILE" / "FILE..." etc from usage
      std::string usage = match[2].str();
      std::regex cap_re(R"(\[?([A-Z][A-Z_]+)\]?\.?\.?\.?)");
      auto cap_begin = std::sregex_iterator(usage.begin(), usage.end(), cap_re);
      auto cap_end = std::sregex_iterator();
      for (auto it = cap_begin; it != cap_end; ++it) {
        doc.output_labels.push_back((*it)[1].str());
      }
    }

    // Pattern 1: "-a, --all DESCRIPTION" or "-a, --all=ARG DESCRIPTION"
    if (std::regex_search(line, match, option_re_)) {
      CommandOption opt;
      opt.short_opt = match[1].str(); // "-a"

      std::string long_part =
          match[2].str(); // "--all=ARG DESCRIPTION" or "--all"
      auto sp_pos = long_part.find(' ');
      // Check for --option=ARG pattern first
      auto eq_pos = long_part.find('=');
      if (eq_pos != std::string::npos) {
        opt.long_opt = long_part.substr(0, eq_pos);
        opt.arg_name = long_part.substr(eq_pos + 1, sp_pos - eq_pos - 1);
        opt.has_arg = true;
        opt.requires_arg = true;
        // Trim arg_name
        opt.arg_name.erase(0, opt.arg_name.find_first_not_of(" \t"));
        opt.arg_name.erase(opt.arg_name.find_last_not_of(" \t") + 1);
      } else if (sp_pos != std::string::npos) {
        opt.long_opt = long_part.substr(0, sp_pos);
        opt.arg_name = long_part.substr(sp_pos + 1);
        opt.arg_name.erase(0, opt.arg_name.find_first_not_of(" \t"));
        opt.arg_name.erase(opt.arg_name.find_last_not_of(" \t") + 1);
        if (!opt.arg_name.empty() && opt.arg_name[0] != '-') {
          opt.has_arg = true;
          // Detect if it requires an argument: look for uppercase ARG-like
          // words
          if (opt.arg_name.size() > 1 && std::isupper(opt.arg_name[0]) &&
              opt.arg_name.find('>') == std::string::npos) {
            opt.requires_arg = true;
          }
        } else {
          opt.arg_name.clear();
        }
      } else {
        opt.long_opt = long_part;
      }
      opt.description = line;
      doc.options.push_back(opt);
      continue;
    }

    // Pattern 2: standalone long option like "--help     display this help"
    // Also matches "--max-count=N" style where N is part of the option
    if (std::regex_search(line, match, solo_long_re_)) {
      CommandOption opt;
      opt.short_opt = "";

      // Check for --option=ARG pattern first (embedded in long_opt)
      std::string raw_long = match[2].str(); // e.g. "--max-count=N" or "--help"
      auto eq_pos = raw_long.find('=');
      if (eq_pos != std::string::npos) {
        opt.long_opt = raw_long.substr(0, eq_pos);
        opt.arg_name = raw_long.substr(eq_pos + 1);
        opt.has_arg = true;
        opt.requires_arg = true;
      } else {
        opt.long_opt = raw_long;
        std::string cap3 = match[3].str();
        // Trim
        cap3.erase(0, cap3.find_first_not_of(" \t"));
        cap3.erase(cap3.find_last_not_of(" \t") + 1);
        // Only treat as argument if it looks like a parameter name:
        // ALL UPPERCASE (FILE, N, MODE, COLS, ACTION) or contains < > |
        bool looks_like_param = false;
        if (!cap3.empty()) {
          bool all_upper = true;
          for (char c : cap3) {
            if (std::isalpha(c) && !std::isupper(c)) {
              all_upper = false;
              break;
            }
          }
          looks_like_param = all_upper || cap3.find('<') != std::string::npos ||
                             cap3.find('>') != std::string::npos;
        }
        if (looks_like_param) {
          opt.arg_name = cap3;
          opt.has_arg = true;
          opt.requires_arg = true;
        } else {
          opt.arg_name.clear();
          opt.has_arg = false;
          opt.requires_arg = false;
        }
      }
      opt.description = line;
      doc.options.push_back(opt);
    }

    // Pattern 3: standalone short option like "-l" on its own
    std::regex solo_short_re(R"(^  (-\w)\s+[a-z])");
    if (std::regex_search(line, match, solo_short_re)) {
      // Only add if no long option version was already added for this short
      // flag
      std::string short_opt = match[1].str();
      bool already_added = false;
      for (const auto &o : doc.options) {
        if (o.short_opt == short_opt) {
          already_added = true;
          break;
        }
      }
      if (!already_added) {
        CommandOption opt;
        opt.short_opt = short_opt;
        opt.description = line;
        doc.options.push_back(opt);
      }
    }
  }

  // Also scan for all-caps words like FILE, DIRECTORY in the full text
  std::regex caps_word_re(R"(\b([A-Z][A-Z_]{2,})\b)");
  auto caps_begin =
      std::sregex_iterator(help_text.begin(), help_text.end(), caps_word_re);
  auto caps_end = std::sregex_iterator();
  for (auto it = caps_begin; it != caps_end; ++it) {
    std::string w = (*it)[1].str();
    if (w != "THE" && w != "THIS" && w != "THAT" && w != "WITH" &&
        w != "FROM" && w != "WHEN" && w != "NOTE" && w != "SEE" &&
        w != "ALSO" && w != "IF" && w != "OPTION" && w != "MANDATORY" &&
        w != "ARGUMENTS" && w != "SORT") {
      doc.output_labels.push_back(w);
    }
  }

  // Remove duplicate labels
  std::set<std::string> unique_labels(doc.output_labels.begin(),
                                      doc.output_labels.end());
  doc.output_labels.assign(unique_labels.begin(), unique_labels.end());

  spdlog::info("DocumentationParser: parsed {} options from '{} --help'",
               doc.options.size(), command);
  return doc;
}

CommandDoc DocumentationParser::parse_man(const std::string &command,
                                          const std::string &man_text) {
  CommandDoc doc;
  doc.command = command;

  std::stringstream ss(man_text);
  std::string line;

  while (std::getline(ss, line)) {
    std::smatch match;

    if (std::regex_search(line, match, man_option_re_)) {
      CommandOption opt;
      opt.short_opt = match[1].str();
      opt.long_opt = match[2].str();
      opt.arg_name = match[3].str();
      opt.description = match[4].str();
      opt.has_arg = !opt.arg_name.empty();
      doc.options.push_back(opt);
    }

    std::regex label_re(R"(\b([A-Z][A-Z_]+)\b)");
    auto labels_begin =
        std::sregex_iterator(line.begin(), line.end(), label_re);
    auto labels_end = std::sregex_iterator();
    for (auto it = labels_begin; it != labels_end; ++it) {
      std::string label = (*it)[1].str();
      if (label != "THE" && label != "THIS" && label != "THAT" &&
          label != "WITH" && label != "FROM" && label != "WHEN" &&
          label != "NOTE" && label != "SEE" && label != "ALSO" &&
          label != "IF" && label != "SYNOPSIS" && label != "DESCRIPTION") {
        doc.output_labels.push_back(label);
      }
    }
  }

  std::set<std::string> unique_labels(doc.output_labels.begin(),
                                      doc.output_labels.end());
  doc.output_labels.assign(unique_labels.begin(), unique_labels.end());

  spdlog::info(
      "DocumentationParser: parsed man page for '{}': {} options, {} labels",
      command, doc.options.size(), doc.output_labels.size());
  return doc;
}

void DocumentationParser::learn_from_doc(CausalModel &model,
                                         const CommandDoc &doc) {
  spdlog::info("DocumentationParser: learning from doc for '{}'", doc.command);

  model.add_node(doc.command, NodeType::COMMAND, doc.command);

  std::string doc_node = doc.command + "_docs";
  model.add_node(doc_node, NodeType::DOCUMENTATION,
                 doc.command + " documentation");
  model.add_edge(doc.command, doc_node, "documented_by", ProvenanceType::DOCUMENTATION);
  model.mark_verified(doc_node);

  for (const auto &opt : doc.options) {
    std::string opt_node;
    if (!opt.long_opt.empty()) {
      opt_node = doc.command + " " + opt.long_opt;
    } else if (!opt.short_opt.empty()) {
      opt_node = doc.command + " " + opt.short_opt;
    } else {
      continue;
    }

    model.add_node(opt_node, NodeType::ABSTRACT, opt.description, false, false);
    model.add_edge(doc_node, opt_node, "has_option", ProvenanceType::DOCUMENTATION);
    model.add_edge(doc.command, opt_node, "supports", ProvenanceType::DOCUMENTATION);

    if (opt.has_arg && !opt.arg_name.empty()) {
      std::string arg_type = opt.arg_name;
      std::transform(arg_type.begin(), arg_type.end(), arg_type.begin(),
                     ::toupper);
      arg_type.erase(std::remove(arg_type.begin(), arg_type.end(), '<'),
                     arg_type.end());
      arg_type.erase(std::remove(arg_type.begin(), arg_type.end(), '>'),
                     arg_type.end());

      if (arg_type == "FILE") {
        model.add_node("concept:file", NodeType::FILE, "file");
        model.add_edge(opt_node, "concept:file", "accepts", ProvenanceType::DOCUMENTATION);
      } else if (arg_type == "DIRECTORY" || arg_type == "DIR") {
        model.add_node("concept:directory", NodeType::DIRECTORY, "directory");
        model.add_edge(opt_node, "concept:directory", "accepts", ProvenanceType::DOCUMENTATION);
      }
    }
  }

  for (const auto &label : doc.output_labels) {
    std::string label_node = "concept:" + label;
    std::string lower_label = label;
    std::transform(lower_label.begin(), lower_label.end(), lower_label.begin(),
                   ::tolower);

    NodeType nt = NodeType::ABSTRACT;
    if (lower_label == "file" || lower_label == "files") {
      nt = NodeType::FILE;
    } else if (lower_label == "directory" || lower_label == "dir" ||
               lower_label == "directories") {
      nt = NodeType::DIRECTORY;
    } else if (lower_label == "process" || lower_label == "processes") {
      nt = NodeType::PROCESS;
    } else if (lower_label == "config" || lower_label == "configuration") {
      nt = NodeType::CONFIG;
    }

    model.add_node(label_node, nt, label, false, false);
    model.add_edge(doc_node, label_node, "describes", ProvenanceType::DOCUMENTATION);
  }

  model.mark_verified(doc.command + "_docs_verified");
  spdlog::info(
      "DocumentationParser: learned {} options and {} concepts from '{}' docs",
      doc.options.size(), doc.output_labels.size(), doc.command);
}

std::string DocumentationParser::classify_token(const std::string &token) {
  if (token == "." || token == "..") {
    return "directory";
  }

  if (token.size() > 0 && token[0] == '.') {
    return "unknown";
  }

  std::string lower = token;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  static const std::vector<std::string> text_extensions = {
      ".txt",  ".md",   ".rst", ".json", ".yaml", ".yml",  ".xml",
      ".html", ".css",  ".js",  ".py",   ".cpp",  ".c",    ".h",
      ".hpp",  ".java", ".rs",  ".go",   ".sh",   ".bash", ".conf",
      ".cfg",  ".ini",  ".log", ".csv",  ".tsv"};

  for (const auto &ext : text_extensions) {
    if (lower.size() >= ext.size() &&
        lower.substr(lower.size() - ext.size()) == ext) {
      return "file";
    }
  }

  return "unknown";
}

void DocumentationParser::discover_token_meaning(
    CausalModel &model, const std::vector<std::string> &tokens,
    const std::string &source_command) {

  spdlog::info(
      "DocumentationParser: discovering meaning of {} tokens from '{}'",
      tokens.size(), source_command);

  std::set<std::string> seen_tokens;
  for (const auto &token : tokens) {
    if (token.empty() || seen_tokens.count(token))
      continue;
    seen_tokens.insert(token);

    std::string classification = classify_token(token);
    std::string token_node = "token:" + token;

    NodeType nt = NodeType::UNKNOWN;
    if (classification == "file")
      nt = NodeType::FILE;
    else if (classification == "directory")
      nt = NodeType::DIRECTORY;

    model.add_node(token_node, nt, token, false, false);
    model.add_edge(source_command, token_node, "outputs", ProvenanceType::DOCUMENTATION);

    if (classification == "file") {
      model.ensure_node("concept:file", NodeType::FILE, "file");
      model.add_edge(token_node, "concept:file", "is_a", ProvenanceType::DOCUMENTATION);
    } else if (classification == "directory") {
      model.ensure_node("concept:directory", NodeType::DIRECTORY, "directory");
      model.add_edge(token_node, "concept:directory", "is_a", ProvenanceType::DOCUMENTATION);
    }

    spdlog::debug("DocumentationParser: token '{}' classified as '{}'", token,
                  classification);
  }
}

// -------------------------------------------------------------------
// Self-Improvement (§5.6) implementation
// -------------------------------------------------------------------

void DocumentationParser::record_option_verification(const std::string &command,
                                                     const std::string &option,
                                                     bool was_correct) {
  auto &q = quality_[command];
  q.total_options_parsed++;
  if (was_correct) {
    q.options_verified_correct++;
    spdlog::debug("DocQuality: '{}' option '{}' verified CORRECT "
                  "(score: {}/{} = {:.1f}%)",
                  command, option, q.options_verified_correct,
                  q.total_options_parsed, doc_reliability(command) * 100.0);
  } else {
    q.options_verified_wrong++;
    // Record as a missed option pattern
    q.missed_options.push_back(option);
    spdlog::debug("DocQuality: '{}' option '{}' verified WRONG "
                  "(score: {}/{} = {:.1f}%)",
                  command, option, q.options_verified_correct,
                  q.total_options_parsed, doc_reliability(command) * 100.0);

    // If reliability drops too low, flag this command's docs as unreliable
    if (doc_reliability(command) < 0.3 && q.total_options_parsed >= 5) {
      spdlog::warn("DocQuality: '{}' documentation is UNRELIABLE "
                   "(reliability={:.1f}%)",
                   command, doc_reliability(command) * 100.0);
    }
  }
}

double DocumentationParser::doc_reliability(const std::string &command) const {
  auto it = quality_.find(command);
  if (it == quality_.end() || it->second.total_options_parsed == 0)
    return 1.0; // No data yet → assume reliable
  const auto &q = it->second;
  return static_cast<double>(q.options_verified_correct) /
         static_cast<double>(q.total_options_parsed);
}

std::string DocumentationParser::generate_improved_pattern() const {
  // Collect all missed option patterns across all commands
  std::unordered_map<std::string, int> pattern_frequency;
  for (const auto &[cmd, q] : quality_) {
    for (const auto &missed : q.missed_options) {
      pattern_frequency[missed]++;
    }
  }

  // If we're consistently missing options with a certain structure,
  // suggest that pattern
  std::string suggestion;
  int best_count = 0;
  for (const auto &[pattern, count] : pattern_frequency) {
    if (count > best_count) {
      best_count = count;
      suggestion = pattern;
    }
  }

  if (!suggestion.empty()) {
    spdlog::info("DocQuality: most commonly missed option pattern: '{}' "
                 "(missed {} times)",
                 suggestion, best_count);
    return suggestion;
  }
  return "";
}

void DocumentationParser::learn_option_manually(
    const std::string &command, const std::string &option,
    const std::string &description) {
  // Add to manual options list
  manual_options_[command].emplace_back(option, description);
  quality_[command].manual_additions++;
  spdlog::info("DocQuality: manually learned option '{} {}'", command, option);
}

size_t DocumentationParser::total_verifications() const {
  size_t total = 0;
  for (const auto &[cmd, q] : quality_) {
    total += q.total_options_parsed;
  }
  return total;
}

void DocumentationParser::reset_tracking(const std::string &command) {
  quality_.erase(command);
  manual_options_.erase(command);
  spdlog::info("DocQuality: reset tracking for '{}'", command);
}

void DocumentationParser::print_stats() const {
  spdlog::info("=== Documentation Parser Self-Improvement Stats ===");
  spdlog::info("Total commands tracked: {}", quality_.size());
  spdlog::info("Total verifications: {}", total_verifications());

  int total_correct = 0, total_wrong = 0, total_manual = 0;
  for (const auto &[cmd, q] : quality_) {
    total_correct += q.options_verified_correct;
    total_wrong += q.options_verified_wrong;
    total_manual += q.manual_additions;
  }
  spdlog::info("Total correct: {} | Total wrong: {} | Manual additions: {}",
               total_correct, total_wrong, total_manual);

  // List commands with lowest reliability
  std::vector<std::pair<double, std::string>> sorted;
  for (const auto &[cmd, q] : quality_) {
    if (q.total_options_parsed > 0) {
      double rel = static_cast<double>(q.options_verified_correct) /
                   q.total_options_parsed;
      sorted.emplace_back(rel, cmd);
    }
  }
  std::sort(sorted.begin(), sorted.end());

  spdlog::info("Lowest reliability commands:");
  for (size_t i = 0; i < std::min(size_t(5), sorted.size()); ++i) {
    spdlog::info("  {}: {:.1f}%", sorted[i].second, sorted[i].first * 100.0);
  }

  if (!manual_options_.empty()) {
    spdlog::info("Manually learned options:");
    for (const auto &[cmd, opts] : manual_options_) {
      for (const auto &[opt, desc] : opts) {
        spdlog::info("  {} {}: {}", cmd, opt, desc);
      }
    }
  }
}

} // namespace neaigon
