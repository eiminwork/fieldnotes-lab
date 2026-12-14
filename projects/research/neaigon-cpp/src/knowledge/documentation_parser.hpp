#pragma once

#include "knowledge/causal_graph.hpp"
#include "types.hpp"
#include <regex>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// CommandOption / CommandDoc — parsed documentation structures
// -------------------------------------------------------------------
struct CommandOption {
  std::string short_opt;     // e.g., "-l"
  std::string long_opt;      // e.g., "--all"
  std::string arg_name;      // e.g., "FILE" or "DIRECTORY"
  std::string description;   // e.g., "list all files"
  bool has_arg = false;      // does this option take an argument?
  bool requires_arg = false; // does the option NEED an argument value?
};

struct CommandDoc {
  std::string command;
  std::vector<CommandOption> options;
  std::string description;
  std::vector<std::string> output_labels; // e.g., "FILE", "DIRECTORY"
};

// -------------------------------------------------------------------
// DocumentationParser — extracts structured option schemas from
// --help output and man pages using regex patterns.
// With self-improvement: tracks accuracy per command, adjusts patterns.
// -------------------------------------------------------------------
class DocumentationParser {
public:
  DocumentationParser();

  // Parsing methods
  CommandDoc parse_help(const std::string &command,
                        const std::string &help_text);
  CommandDoc parse_man(const std::string &command, const std::string &man_text);

  // Learning into causal graph
  void learn_from_doc(CausalModel &model, const CommandDoc &doc);

  // Token discovery
  void discover_token_meaning(CausalModel &model,
                              const std::vector<std::string> &tokens,
                              const std::string &source_command);
  std::string classify_token(const std::string &token);

  // ---------- Self-Improvement (§5.6) ----------

  // Track documentation quality: called after verifying an option
  void record_option_verification(const std::string &command,
                                  const std::string &option, bool was_correct);

  // Get the documentation reliability score for a command (0.0 - 1.0)
  double doc_reliability(const std::string &command) const;

  // Generate an improved regex pattern based on collected data
  std::string generate_improved_pattern() const;

  // Learn from manual corrections: if the engine discovers an option
  // through experiment that the parser missed, add it to the known list
  void learn_option_manually(const std::string &command,
                             const std::string &option,
                             const std::string &description);

  // Return the total number of verification records
  size_t total_verifications() const;

  // Reset tracking for a specific command
  void reset_tracking(const std::string &command);

  // Debug: print self-improvement statistics
  void print_stats() const;

private:
  // Parsing regex patterns
  std::regex option_re_;
  std::regex solo_long_re_;
  std::regex usage_re_;
  std::regex description_re_;
  std::regex man_option_re_;

  // Self-improvement tracking structures
  struct CommandDocQuality {
    int total_options_parsed = 0;
    int options_verified_correct = 0;
    int options_verified_wrong = 0;
    int manual_additions = 0;
    std::vector<std::string>
        missed_options; // options found by experiment but not by parser
  };
  std::unordered_map<std::string, CommandDocQuality> quality_;

  // Manually learned options: command -> [(option, description)]
  std::unordered_map<std::string,
                     std::vector<std::pair<std::string, std::string>>>
      manual_options_;
};

} // namespace neaigon