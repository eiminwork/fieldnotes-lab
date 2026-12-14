#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/trace_verbalizer.hpp"
#include "types.hpp"
#include <functional>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// InteractiveRefiner — handles user feedback, refinement loops,
// property-based verification, and "why" explanation requests.
// Completes Layer 5's Interactive Refinement Loop.
// -------------------------------------------------------------------
struct RefinementState {
  std::string original_query;
  std::string current_command;
  double user_confidence = 0.5;
  int refinement_round = 0;
  bool confirmed = false;
  std::vector<std::string> alternative_commands;
  std::string user_correction_note;
};

enum class VerificationTier {
  COMPILATION = 0,
  OUTPUT_ASSERTION = 1,
  PROPERTY_BASED_TESTING = 2,
  SPEC_FROM_EXAMPLES = 3,
  INTERACTIVE_REFINEMENT = 4
};

struct PropertyTest {
  std::string description;
  std::function<bool(const Observation &)> check;
};

class InteractiveRefiner {
public:
  InteractiveRefiner(CausalModel &model, PatternMemory &memory,
                     TraceVerbalizer &verbalizer)
      : model_(model), memory_(memory), verbalizer_(verbalizer) {}

  // Process user feedback (correction or confirmation)
  // Returns: natural language response explaining what was learned
  std::string process_feedback(const std::string &original_belief,
                               const std::string &correction);

  // Handle an interactive refinement session for ambiguous commands
  // Returns: the refined action that the user confirmed
  Action refine_intent(Intent &intent, const std::string &user_raw);

  // Engage the user to confirm assumptions when confidence is low
  std::string request_clarification(const std::string &question,
                                    const std::vector<std::string> &options);

  // Check if a refinement is needed based on confidence
  bool needs_refinement(const Intent &intent, double min_confidence = 0.6);

  // Register a user correction as a learning episode
  void record_correction(const std::string &original_belief,
                         const std::string &correction,
                         bool correction_accepted);

  // Generate property-based tests for a given command/action
  std::vector<PropertyTest> generate_property_tests(const std::string &command);

  // Run property tests against an observation
  std::vector<std::pair<std::string, bool>>
  run_property_tests(const std::string &command,
                     const Observation &observation);

  // Explain "why" something happened using the trace verbalizer
  std::string explain_why(const std::string &query);

  // Handle "why did this fail" - detailed failure explanation
  std::string explain_failure(const std::string &command,
                              const Prediction &prediction,
                              const Observation &observation);

  // Get current refinement state
  const RefinementState &state() const { return state_; }

private:
  // Find alternative commands that could satisfy the same intent
  std::vector<std::string> find_alternatives(const std::string &command);

  // Update the causal graph based on user correction
  void apply_correction(const std::string &original_belief,
                        const std::string &correction);

  CausalModel &model_;
  PatternMemory &memory_;
  TraceVerbalizer &verbalizer_;
  RefinementState state_;
};

} // namespace neaigon