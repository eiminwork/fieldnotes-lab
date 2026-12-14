#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// TraceVerbalizer — traces the full experiment chain for each belief
// in the causal graph and produces human-readable explanations of why
// the engine believes something.
// -------------------------------------------------------------------
struct TraceStep {
  std::string episode_id;
  std::string description;
  std::string context; // "experiment", "documentation", "user_correction"
  double confidence_before;
  double confidence_after;
  std::string evidence;
};

struct BeliefTrace {
  std::string belief; // e.g., "mkdir creates directories"
  std::string node_id;
  std::vector<TraceStep> steps;
  double current_confidence;
  int total_observations;
  bool verified;
};

class TraceVerbalizer {
public:
  TraceVerbalizer(CausalModel &model, PatternMemory &memory)
      : model_(model), memory_(memory) {}

  // Trace the full belief chain for a given node or edge in the causal graph
  BeliefTrace trace_belief(const std::string &node_id);

  // Trace belief for a command's success probability
  BeliefTrace trace_command_belief(const std::string &command);

  // Trace belief for a specific edge relationship
  BeliefTrace trace_edge_belief(const std::string &from_node,
                                const std::string &to_node);

  // Generate a full "why" explanation string for any query
  std::string explain_why(const std::string &query);

  // Generate a concise "why" explanation for a command
  std::string explain_command(const std::string &command);

  // Generate "why" explanation for a failed prediction
  std::string explain_failure(const std::string &command,
                              const Prediction &prediction,
                              const Observation &observation);

  // Generate a "why not" explanation — why a command/concept was rejected
  std::string explain_why_not(const std::string &query);

  // Generate a "why not" explanation for a specific edge
  std::string explain_why_not_edge(const std::string &from, const std::string &to);

private:
  // Collect experiment episodes from pattern memory related to a node
  std::vector<TraceStep> collect_experiment_steps(const std::string &node_id);

  // Format a trace into readable text
  std::string format_trace(const BeliefTrace &trace, int detail_level = 1);

  CausalModel &model_;
  PatternMemory &memory_;
};

} // namespace neaigon