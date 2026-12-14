#include "learning/interactive_refiner.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/trace_verbalizer.hpp"
#include "types.hpp"
#include <algorithm>
#include <sstream>

namespace neaigon {

std::vector<std::string>
InteractiveRefiner::find_alternatives(const std::string &command) {
  std::vector<std::string> alternatives;

  // Scan the causal graph for commands that share similar documentation
  // or concept nodes with the target command.
  auto incoming = model_.incoming_edges(command);
  std::vector<std::string> shared_concepts;

  for (const auto &[from_id, edge] : incoming) {
    if (edge.relation == "describes" || edge.relation == "outputs") {
      shared_concepts.push_back(from_id);
    }
  }

  // For each shared concept, find other commands connected to it
  for (const auto &concept_id : shared_concepts) {
    auto concept_incoming = model_.incoming_edges(concept_id);
    for (const auto &[from_id, edge] : concept_incoming) {
      const CausalNode *node = model_.get_node(from_id);
      if (node && node->type == NodeType::COMMAND && from_id != command) {
        if (std::find(alternatives.begin(), alternatives.end(), from_id) ==
            alternatives.end()) {
          alternatives.push_back(from_id);
        }
      }
    }
  }

  // Add well-known command aliases and alternatives
  static const std::unordered_map<std::string, std::vector<std::string>>
      k_known_alternatives = {
          {"ls", {"dir", "find"}},
          {"dir", {"ls", "find"}},
          {"cat", {"less", "more", "head", "tail"}},
          {"python3", {"python"}},
          {"python", {"python3"}},
          {"g++", {"clang++"}},
          {"clang++", {"g++"}},
          {"apt", {"apt-get"}},
          {"apt-get", {"apt"}},
          {"rm", {"unlink"}},
          {"cp", {"rsync"}},
          {"grep", {"egrep", "fgrep", "ripgrep", "rg"}},
          {"find", {"locate", "fd"}},
          {"less", {"more", "cat"}},
          {"vim", {"nano", "vi", "emacs"}},
          {"nano", {"vim", "vi"}},
      };

  auto it = k_known_alternatives.find(command);
  if (it != k_known_alternatives.end()) {
    for (const auto &alt : it->second) {
      if (std::find(alternatives.begin(), alternatives.end(), alt) ==
          alternatives.end()) {
        alternatives.push_back(alt);
      }
    }
  }

  return alternatives;
}

void InteractiveRefiner::apply_correction(const std::string &original_belief,
                                          const std::string &correction) {
  // Decrement confidence in the original belief
  auto edges = model_.get_edges(original_belief);
  if (edges) {
    for (const auto &edge_pair : *edges) {
      // Increment beta (failure count) to reduce confidence
      // This is done by observing a failure for each edge
      model_.observe_and_learn(original_belief, edge_pair.first, false);
    }
  }

  // If the correction looks like a command name, add it as a verified node
  if (!correction.empty() && correction.find(' ') == std::string::npos &&
      correction.find(':') == std::string::npos) {
    model_.add_node(correction, NodeType::COMMAND, correction, true, false);
    model_.add_edge(correction, correction + "_success", "produces", ProvenanceType::USER_CORRECTION);

    // Link the correction to the original belief's concepts
    auto incoming = model_.incoming_edges(original_belief);
    for (const auto &[from_id, edge] : incoming) {
      if (edge.relation == "describes" || edge.relation == "outputs") {
        model_.add_edge(correction, from_id, edge.relation, ProvenanceType::USER_CORRECTION);
      }
    }
  }
}

std::string
InteractiveRefiner::process_feedback(const std::string &original_belief,
                                     const std::string &correction) {
  std::ostringstream response;

  bool is_correction = !correction.empty() && correction.find("yes") != 0 &&
                       correction.find("correct") != 0 &&
                       correction.find("right") != 0;

  if (is_correction) {
    record_correction(original_belief, correction, false);
    apply_correction(original_belief, correction);

    response
        << "Thank you for the correction. I've updated my understanding.\n";
    response << "I previously believed '" << original_belief
             << "' but you've indicated that \n";
    response << "'" << correction << "' is more accurate.\n";
    response
        << "I've decreased my confidence in the original belief and will\n";
    response << "prioritize learning more about '" << correction << "'.\n";

    // Store this correction as an episode
    Episode episode;
    episode.intent.type = "user_correction";
    episode.intent.tool = original_belief;
    episode.intent.raw_text =
        "correction: " + original_belief + " -> " + correction;
    episode.context = "user_correction";
    episode.learning_delta = "corrected:" + original_belief + "->" + correction;
    memory_.store(episode);
  } else {
    // Confirmation - reinforce the belief
    record_correction(original_belief, correction, true);

    auto edges = model_.get_edges(original_belief);
    if (edges) {
      for (const auto &edge_pair : *edges) {
        model_.observe_and_learn(original_belief, edge_pair.first, true);
      }
    }

    response << "Confirmed! I'll strengthen my confidence in '"
             << original_belief << "'.\n";

    Episode episode;
    episode.intent.type = "user_confirmation";
    episode.intent.tool = original_belief;
    episode.intent.raw_text = "confirmed: " + original_belief;
    episode.context = "user_confirmation";
    episode.learning_delta = "confirmed:" + original_belief;
    memory_.store(episode);
  }

  // Show the updated belief trace
  response << "\nUpdated belief trace:\n";
  response << verbalizer_.explain_command(original_belief);

  return response.str();
}

Action InteractiveRefiner::refine_intent(Intent &intent,
                                         const std::string &user_raw) {
  state_.original_query = user_raw;
  state_.refinement_round++;

  // Phase 1: If we have a tool in mind, check if refinement is needed
  Action action;
  action.command = intent.tool;

  if (!intent.tool.empty() && needs_refinement(intent)) {
    state_.current_command = intent.tool;
    state_.alternative_commands = find_alternatives(intent.tool);

    // If alternatives exist, note them for the next round
    if (!state_.alternative_commands.empty()) {
      state_.user_confidence = 0.4; // Low confidence - needs user input
    }
  }

  // Build the action from the refined intent
  action.command = intent.tool;
  action.args = intent.parameters;
  action.timeout_seconds = 5;

  return action;
}

std::string InteractiveRefiner::request_clarification(
    const std::string &question, const std::vector<std::string> &options) {
  std::ostringstream msg;
  msg << question << "\n";
  if (!options.empty()) {
    msg << "Options:\n";
    for (size_t i = 0; i < options.size(); ++i) {
      msg << "  " << (i + 1) << ". " << options[i] << "\n";
    }
    msg << "Please choose an option or provide your own answer.";
  }
  return msg.str();
}

bool InteractiveRefiner::needs_refinement(const Intent &intent,
                                          double min_confidence) {
  // Check if the causal graph has high confidence for this command
  auto edges = model_.get_edges(intent.tool);
  if (!edges || edges->empty()) {
    return true; // No knowledge → needs refinement
  }

  double avg_confidence = 0.0;
  for (const auto &edge_pair : *edges) {
    avg_confidence += edge_pair.second.probability();
  }
  avg_confidence /= static_cast<double>(edges->size());

  // Also check if the command is marked as missing or broken
  const CausalNode *node = model_.get_node(intent.tool);

  return (avg_confidence < min_confidence) || (node && !node->verified);
}

void InteractiveRefiner::record_correction(const std::string &original_belief,
                                           const std::string &correction,
                                           bool correction_accepted) {
  state_.original_query = original_belief;
  state_.user_correction_note = correction;
  state_.confirmed = correction_accepted;
}

std::vector<PropertyTest>
InteractiveRefiner::generate_property_tests(const std::string &command) {
  std::vector<PropertyTest> tests;

  // Generic property: exit code 0 means success
  tests.push_back({"exit code is 0",
                   [](const Observation &obs) { return obs.exit_code == 0; }});

  // Generic property: output should not be empty for read commands
  if (command == "ls" || command == "cat" || command == "ps" ||
      command == "df" || command == "free") {
    tests.push_back({"produces non-empty stdout", [](const Observation &obs) {
                       return !obs.stdout_str.empty();
                     }});
  }

  // Command-specific properties
  if (command == "wc") {
    tests.push_back(
        {"output is a single number line", [](const Observation &obs) {
           std::string out = obs.stdout_str;
           return !out.empty() && std::isdigit(out[0]);
         }});
  }

  if (command == "ls") {
    tests.push_back({"output contains newlines (multiple entries)",
                     [](const Observation &obs) {
                       return obs.stdout_str.find('\n') != std::string::npos;
                     }});
  }

  if (command == "pwd") {
    tests.push_back(
        {"output starts with '/' (absolute path)", [](const Observation &obs) {
           return !obs.stdout_str.empty() && obs.stdout_str[0] == '/';
         }});
  }

  if (command == "date") {
    tests.push_back(
        {"output contains current year digits", [](const Observation &obs) {
           return obs.stdout_str.find("202") != std::string::npos;
         }});
  }

  if (command == "whoami") {
    tests.push_back(
        {"output is non-empty and has no spaces", [](const Observation &obs) {
           std::string out = obs.stdout_str;
           return !out.empty() && out.find(' ') == std::string::npos;
         }});
  }

  return tests;
}

std::vector<std::pair<std::string, bool>>
InteractiveRefiner::run_property_tests(const std::string &command,
                                       const Observation &observation) {
  std::vector<std::pair<std::string, bool>> results;
  auto tests = generate_property_tests(command);

  for (const auto &test : tests) {
    bool passed = test.check(observation);
    results.push_back({test.description, passed});

    // Record property test result in learning delta
    if (!passed) {
      std::string prop_node = command + "_property_" + test.description;
      model_.add_node(prop_node, NodeType::TEST, test.description, false,
                      false);
      model_.add_edge(command, prop_node, "test_failed", ProvenanceType::USER_CORRECTION);
    }
  }

  return results;
}

std::string InteractiveRefiner::explain_why(const std::string &query) {
  return verbalizer_.explain_why(query);
}

std::string
InteractiveRefiner::explain_failure(const std::string &command,
                                    const Prediction &prediction,
                                    const Observation &observation) {
  return verbalizer_.explain_failure(command, prediction, observation);
}

} // namespace neaigon