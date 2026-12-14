#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/documentation_parser.hpp"
#include "knowledge/experiment_queue.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <memory>
#include <string>

namespace neaigon {

// -------------------------------------------------------------------
// Observer — compares predictions to observations, updates causal model,
//           triggers seed meta-rules, and generates micro-experiments
// -------------------------------------------------------------------
class Observer {
public:
  Observer(CausalModel &model, PatternMemory &memory);

  // Main learning entry point — called after every execution
  void learn(const std::string &command, const Prediction &prediction,
             const Observation &observation);

  // Seed meta-rules — hardcoded bootstrapping triggers
  void check_seed_rules(const std::string &command, const Observation &obs);

  // Handle unexpected outcomes — hypothesize latent causes
  void handle_mismatch(const std::string &command, const std::string &expected,
                       const Observation &obs);

  // Access the experiment queue
  ExperimentQueue &experiments() { return exp_queue_; }

  // Record verification for self-improvement tracking
  void record_verification(const std::string &command,
                           const std::string &option, bool was_correct) {
    doc_parser_.record_option_verification(command, option, was_correct);
  }

  // Access the doc parser for stats
  const DocumentationParser &doc_parser() const { return doc_parser_; }

  // Callback to let the observer signal that a command exists (exit != 127)
  // The cognitive_loop uses this to call planner->mark_command_confirmed
  std::function<void(const std::string &)> on_command_confirmed;

  // Store help text per command for later operand inference
  std::unordered_map<std::string, std::string> stored_help_;

private:
  // Process --help output into structured knowledge
  void process_help_output(const std::string &command, const Observation &obs);

  // Generate micro-experiments from parsed documentation claims
  void generate_experiments(const std::string &command, const CommandDoc &doc);

  // Generate token classification experiments from command output
  // (gated: only if exit=0, stdout not empty, and not "usage:")
  void generate_token_experiments(const std::string &command,
                                  const Observation &obs);

  CausalModel &model_;
  PatternMemory &memory_;
  DocumentationParser doc_parser_;
  ExperimentQueue exp_queue_;
};

} // namespace neaigon