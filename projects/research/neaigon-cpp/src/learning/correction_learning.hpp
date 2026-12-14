#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <string>

namespace neaigon {

// -------------------------------------------------------------------
// CorrectionLearning — Phase 1 (#6): Learns from user corrections.
// When the user says "no, that's wrong", it reduces confidence in the
// incorrect belief and queues a new experiment with the correction.
// -------------------------------------------------------------------
class CorrectionLearning {
public:
  CorrectionLearning(CausalModel &model, PatternMemory &memory);

  // Process a user correction
  // original_belief: what the engine believed (e.g., "ls -l shows files")
  // correction: what the user says is correct
  void process_correction(const std::string &original_belief,
                          const std::string &correction);

  // Find the causal edge matching a belief description
  struct BeliefMatch {
    std::string from;
    std::string to;
    double current_confidence;
    bool found = false;
  };
  BeliefMatch find_belief(const std::string &description);

  // Decrease confidence in a belief
  void penalize_belief(const std::string &from, const std::string &to,
                       double penalty = 2.0);

  // Queue a new experiment to verify the corrected belief
  void queue_verification(const std::string &command,
                          const std::vector<std::string> &args);

  // Get how many corrections have been processed
  int correction_count() const { return correction_count_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;
  int correction_count_ = 0;

  // Parse a belief string into potential command + option
  std::pair<std::string, std::string> parse_belief(const std::string &belief);
};

} // namespace neaigon