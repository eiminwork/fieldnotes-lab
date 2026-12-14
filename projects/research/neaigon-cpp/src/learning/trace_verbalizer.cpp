#include "learning/trace_verbalizer.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <algorithm>
#include <cmath>
#include <sstream>

namespace neaigon {

// ... existing code stays ...

std::vector<TraceStep>
TraceVerbalizer::collect_experiment_steps(const std::string &node_id) {
  std::vector<TraceStep> steps;

  // Search pattern memory for episodes that mention this node in learning_delta
  // or intent fields. We use similarity search by scanning recent episodes.
  static constexpr int kMaxSearch = 200;
  auto recent = memory_.recent(kMaxSearch);

  for (const auto &ep : recent) {
    bool matches = false;
    std::string desc;

    // Check learning_delta for node_id mentions
    if (ep.learning_delta.find(node_id) != std::string::npos) {
      matches = true;
      desc = ep.learning_delta;
    }

    // Check intent tool
    if (ep.intent.tool == node_id) {
      matches = true;
      if (desc.empty())
        desc = "executed " + node_id;
    }

    // Check context for experiment types
    if (ep.context.find("experiment") != std::string::npos &&
        ep.intent.tool.find(node_id) != std::string::npos) {
      matches = true;
      if (desc.empty())
        desc = "micro-experiment on " + node_id;
    }

    if (!matches)
      continue;

    TraceStep step;
    step.episode_id = std::to_string(ep.id);
    step.description = desc;
    step.context = ep.context;

    // Extract confidence from observation
    if (ep.observation.exit_code == 0) {
      step.confidence_after = 1.0;
      step.confidence_before = 0.5; // default prior
      step.evidence = "exit code 0 - success";
    } else if (ep.observation.exit_code == 127) {
      step.confidence_after = 0.0;
      step.confidence_before = 0.5;
      step.evidence = "exit code 127 - command not found";
    } else {
      step.confidence_after = 0.0;
      step.confidence_before = 0.5;
      step.evidence = "exit code " + std::to_string(ep.observation.exit_code);
    }

    // If prediction exists, use it for before/after
    if (!ep.prediction.command.empty()) {
      step.confidence_before = ep.prediction.success_probability;
    }

    steps.push_back(step);
  }

  // Also collect from causal graph edges
  auto edges = model_.get_edges(node_id);
  if (edges) {
    for (const auto &edge_pair : *edges) {
      const auto &target = edge_pair.first;
      const auto &edge = edge_pair.second;
      // Check if we already have a step covering this edge
      bool found = false;
      for (const auto &s : steps) {
        if (s.description.find(target) != std::string::npos) {
          found = true;
          break;
        }
      }
      if (!found) {
        TraceStep step;
        step.episode_id = "graph:" + node_id + "->" + target;
        step.description = "causal edge: " + node_id + " -> " + target + " (" +
                           edge.relation + ")";
        step.context = "causal_graph";
        step.confidence_before = 0.5;
        step.confidence_after = edge.probability();
        step.evidence =
            "alpha=" + std::to_string((int)edge.alpha) +
            ", beta=" + std::to_string((int)edge.beta) +
            ", probability=" + std::to_string((int)(edge.probability() * 100)) +
            "%";
        steps.push_back(step);
      }
    }
  }

  return steps;
}

BeliefTrace TraceVerbalizer::trace_belief(const std::string &node_id) {
  BeliefTrace trace;
  trace.node_id = node_id;

  // Get the node label if it exists
  const CausalNode *node = model_.get_node(node_id);
  if (node) {
    trace.belief = node->label.empty() ? node_id : node->label;
    trace.verified = node->verified;
  } else {
    trace.belief = node_id;
    trace.verified = false;
  }

  trace.steps = collect_experiment_steps(node_id);

  // Calculate current confidence from the causal graph edges
  auto edges = model_.get_edges(node_id);
  if (edges) {
    double total_prob = 0.0;
    int count = 0;
    for (const auto &edge_pair : *edges) {
      const auto &edge = edge_pair.second;
      total_prob += edge.probability();
      count += (int)edge.alpha + (int)edge.beta;
    }
    trace.total_observations = count;
    trace.current_confidence =
        edges->empty() ? 0.5
                       : (total_prob / static_cast<double>(edges->size()));
  } else {
    trace.current_confidence = 0.5;
    trace.total_observations = 0;
  }

  return trace;
}

BeliefTrace TraceVerbalizer::trace_command_belief(const std::string &command) {
  return trace_belief(command);
}

BeliefTrace TraceVerbalizer::trace_edge_belief(const std::string &from_node,
                                               const std::string &to_node) {
  BeliefTrace trace;
  trace.node_id = from_node + " -> " + to_node;
  trace.belief = "causal relationship: " + from_node + " affects " + to_node;

  // Find the specific edge (get_edges returns vector of pairs)
  auto edges = model_.get_edges(from_node);
  if (edges) {
    for (const auto &edge_pair : *edges) {
      if (edge_pair.first == to_node) {
        const auto &edge = edge_pair.second;
        trace.current_confidence = edge.probability();
        trace.total_observations = (int)edge.alpha + (int)edge.beta;
        trace.verified = edge.probability() > 0.7;

        TraceStep step;
        step.episode_id = "edge:" + from_node + "->" + to_node;
        step.description = edge.relation + " relationship";
        step.context = "causal_graph";
        step.confidence_before = 0.5;
        step.confidence_after = edge.probability();
        step.evidence =
            "alpha=" + std::to_string((int)edge.alpha) +
            ", beta=" + std::to_string((int)edge.beta) +
            ", probability=" + std::to_string((int)(edge.probability() * 100)) +
            "%";
        trace.steps.push_back(step);
        break;
      }
    }
  }

  return trace;
}

std::string TraceVerbalizer::format_trace(const BeliefTrace &trace,
                                          int detail_level) {
  std::ostringstream out;

  out << "=== Belief Trace: '" << trace.belief << "' ===\n";
  out << "Node: " << trace.node_id << "\n";
  out << "Status: " << (trace.verified ? "VERIFIED" : "UNCERTAIN") << "\n";
  out << "Current confidence: "
      << std::to_string((int)(trace.current_confidence * 100)) << "%\n";
  out << "Total observations: " << trace.total_observations << "\n";

  if (trace.steps.empty()) {
    out << "No experiment history found for this belief.\n";
    out << "(This belief may have been created from documentation "
           "but not yet verified by experiment.)\n";
    return out.str();
  }

  out << "\nExperiment chain (" << trace.steps.size() << " steps):\n";
  out << "------------------------------------------------\n";

  for (size_t i = 0; i < trace.steps.size(); ++i) {
    const auto &step = trace.steps[i];
    out << "Step " << (i + 1) << ": " << step.description << "\n";
    if (detail_level >= 1) {
      out << "  Context: " << step.context << "\n";
      out << "  Confidence: "
          << std::to_string((int)(step.confidence_before * 100)) << "% -> "
          << std::to_string((int)(step.confidence_after * 100)) << "%\n";
      out << "  Evidence: " << step.evidence << "\n";
    }
    if (detail_level >= 2) {
      out << "  Episode ID: " << step.episode_id << "\n";
    }
    out << "\n";
  }

  return out.str();
}

std::string TraceVerbalizer::explain_why(const std::string &query) {
  // Try to interpret the query as a node name or command
  std::string lower = query;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Check if it's a "why did this fail" type query
  if (lower.find("fail") != std::string::npos ||
      lower.find("error") != std::string::npos) {
    // Extract command name
    std::string cmd;
    // Simple heuristic: last word before "fail" / "error"
    std::istringstream iss(lower);
    std::string word;
    while (iss >> word) {
      if (word == "fail" || word == "failed" || word == "error")
        break;
      cmd = word;
    }
    if (!cmd.empty()) {
      // Check if this is a known node
      if (model_.has_node(cmd)) {
        auto trace = trace_command_belief(cmd);
        return format_trace(trace, 1);
      }
    }
  }

  // Try direct node lookup
  if (model_.has_node(query)) {
    auto trace = trace_belief(query);
    return format_trace(trace, 1);
  }

  if (model_.has_node(lower)) {
    auto trace = trace_belief(lower);
    return format_trace(trace, 1);
  }

  // Try as command
  if (model_.has_node(query)) {
    auto trace = trace_command_belief(query);
    return format_trace(trace, 1);
  }

  // Search all nodes for matching label
  for (const auto &[node_id, node] : model_.all_nodes()) {
    std::string id_lower = node_id;
    std::transform(id_lower.begin(), id_lower.end(), id_lower.begin(),
                   ::tolower);
    std::string label_lower = node.label;
    std::transform(label_lower.begin(), label_lower.end(), label_lower.begin(),
                   ::tolower);
    if (id_lower.find(lower) != std::string::npos ||
        label_lower.find(lower) != std::string::npos) {
      auto trace = trace_belief(node_id);
      return format_trace(trace, 1);
    }
  }

  return "I don't have any knowledge about '" + query +
         "' in my causal graph. I haven't learned anything about " +
         "this concept through experimentation yet.";
}

std::string TraceVerbalizer::explain_command(const std::string &command) {
  auto trace = trace_command_belief(command);
  return format_trace(trace, 1);
}

std::string TraceVerbalizer::explain_failure(const std::string &command,
                                             const Prediction &prediction,
                                             const Observation &observation) {
  std::ostringstream out;

  out << "=== Failure Analysis: '" << command << "' ===\n\n";

  out << "What I predicted: "
      << std::to_string((int)(prediction.success_probability * 100))
      << "% success probability\n";
  out << "What happened: exit code " << observation.exit_code << "\n";

  if (!observation.stderr_str.empty()) {
    out << "Error output: " << observation.stderr_str.substr(0, 200) << "\n";
  }

  // Trace the belief chain for this command
  auto trace = trace_command_belief(command);
  out << "\nBelief chain for '" << command << "':\n";
  out << format_trace(trace, 1);

  // Generate failure explanation
  if (observation.exit_code == 127) {
    out << "\nRoot cause: Command '" << command
        << "' not found on system PATH.\n";
    out << "Recommendation: Install '" << command
        << "' or check if the command name is correct.\n";
  } else if (observation.exit_code != 0) {
    out << "\nRoot cause: Command exited with code " << observation.exit_code
        << ".\n";
    if (!observation.stderr_str.empty()) {
      std::string stderr_lower = observation.stderr_str;
      std::transform(stderr_lower.begin(), stderr_lower.end(),
                     stderr_lower.begin(), ::tolower);
      if (stderr_lower.find("permission") != std::string::npos) {
        out << "Likely cause: Permission denied.\n";
        out << "Recommendation: Use appropriate permissions or sudo.\n";
      } else if (stderr_lower.find("not found") != std::string::npos) {
        out << "Likely cause: Missing file or dependency.\n";
        out << "Recommendation: Check that all required files exist.\n";
      } else if (stderr_lower.find("syntax") != std::string::npos) {
        out << "Likely cause: Syntax error in command or code.\n";
        out << "Recommendation: Verify the command syntax.\n";
      }
    }
  }

  return out.str();
}

std::string TraceVerbalizer::explain_why_not(const std::string &query) {
  std::string lower = query;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  std::ostringstream out;
  out << "=== Why Not: '" << query << "' ===\n\n";

  // Find the target command/concept from the query
  std::string target;
  static const std::vector<std::string> stop_words = {
      "why", "not", "is", "the", "a", "an", "can", "i", "use", "does", "do"};
  std::istringstream iss(lower);
  std::string word;
  while (iss >> word) {
    if (std::find(stop_words.begin(), stop_words.end(), word) ==
        stop_words.end()) {
      target = word;
      break;
    }
  }

  if (target.empty()) {
    out << "Could not parse target from '" << query << "'.\n";
    return out.str();
  }

  bool found_any = false;

  // Check if the target exists in the graph
  if (!model_.has_node(target)) {
    out << "Command '" << target << "' is not in my knowledge graph.\n";
    // Check if it might be a missing package
    out << "Possible reasons:\n";
    out << "  - Not installed on this system\n";
    out << "  - Not yet discovered through autonomous exploration\n";
    out << "  - Skipped because it's an interactive command\n\n";
    found_any = true;
  }

  // Search for refuted edges connected to the target
  for (const auto &[node_id, node] : model_.all_nodes()) {
    auto edges = model_.get_edges(node_id);
    if (!edges)
      continue;

    for (const auto &[to_id, edge] : *edges) {
      bool involves_target =
          (node_id.find(target) != std::string::npos ||
           to_id.find(target) != std::string::npos);

      if (!involves_target)
        continue;

      if (edge.status == EdgeStatus::REFUTED) {
        out << "✗ REFUTED: " << node_id << " -> " << to_id << "\n";
        if (!edge.mechanism.empty()) {
          out << "  Mechanism: " << edge.mechanism << "\n";
        }
        out << "  Provenance: " << provenance_string(edge.provenance) << "\n";
        out << "  Confidence: " << (int)(edge.probability() * 100) << "%\n";
        out << "  Observations: " << (int)(edge.alpha + edge.beta) << "\n\n";
        found_any = true;
      }

      if (edge.status == EdgeStatus::STALE) {
        out << "⚠ STALE: " << node_id << " -> " << to_id << "\n";
        out << "  This belief has decayed and needs re-verification.\n";
        out << "  Previous confidence: " << (int)(edge.probability() * 100)
            << "%\n\n";
        found_any = true;
      }

      if (edge.probability() < 0.5 && edge.status != EdgeStatus::REFUTED &&
          edge.status != EdgeStatus::STALE) {
        out << "⚠ LOW CONFIDENCE: " << node_id << " -> " << to_id << "\n";
        out << "  Confidence: " << (int)(edge.probability() * 100) << "%\n";
        out << "  Status: " << edge_status_string(edge.status) << "\n";
        if (!edge.mechanism.empty()) {
          out << "  Mechanism: " << edge.mechanism << "\n";
        }
        out << "  Observations: " << (int)(edge.alpha + edge.beta) << "\n\n";
        found_any = true;
      }
    }
  }

  if (!found_any) {
    out << "No negative information found for '" << target << "'.\n";
    out << "This means either:\n";
    out << "  - The command works fine in my knowledge graph\n";
    out << "  - I haven't tested it enough to find issues\n";
    out << "  - It hasn't been explored yet\n";
  }

  return out.str();
}

std::string TraceVerbalizer::explain_why_not_edge(const std::string &from,
                                                  const std::string &to) {
  std::ostringstream out;
  out << "=== Why Not: '" << from << " -> " << to << "' ===\n\n";

  auto edges = model_.get_edges(from);
  if (!edges) {
    out << "No edges from '" << from << "' found.\n";
    return out.str();
  }

  for (const auto &[to_id, edge] : *edges) {
    if (to_id != to)
      continue;

    out << "Edge: " << from << " -> " << to << "\n";
    out << "Relation: " << edge.relation << "\n";
    out << "Status: " << edge_status_string(edge.status) << "\n";
    out << "Confidence: " << (int)(edge.probability() * 100) << "%\n";
    out << "Observations: " << (int)(edge.alpha + edge.beta) << "\n";
    if (!edge.mechanism.empty()) {
      out << "Mechanism: " << edge.mechanism << "\n";
    }
    out << "Provenance: " << provenance_string(edge.provenance) << "\n";

    if (edge.status == EdgeStatus::REFUTED) {
      out << "\nThis edge was REFUTED — it was tested and failed.\n";
    } else if (edge.status == EdgeStatus::STALE) {
      out << "\nThis edge is STALE — the belief has decayed over time.\n";
    } else if (edge.probability() < 0.5) {
      out << "\nThis edge has LOW CONFIDENCE — not enough evidence yet.\n";
    } else {
      out << "\nThis edge is active but may not match your query.\n";
    }

    return out.str();
  }

  out << "No edge from '" << from << "' to '" << to << "' found.\n";
  return out.str();
}

} // namespace neaigon