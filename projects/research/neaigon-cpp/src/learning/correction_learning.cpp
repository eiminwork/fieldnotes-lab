#include "learning/correction_learning.hpp"
#include <algorithm>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

CorrectionLearning::CorrectionLearning(CausalModel &model,
                                       PatternMemory &memory)
    : model_(model), memory_(memory) {
  spdlog::info("CorrectionLearning created");
}

std::pair<std::string, std::string>
CorrectionLearning::parse_belief(const std::string &belief) {
  // Try to extract command and option from a belief string
  // e.g., "ls -l shows files" -> ("ls", "-l")
  // e.g., "std::sort sorts in ascending order" -> ("std::sort", "ascending")
  std::regex cmd_re(R"(([\w:\.]+)\s+(-{1,2}[\w-]+))");
  std::smatch m;
  if (std::regex_search(belief, m, cmd_re)) {
    return {m[1].str(), m[2].str()};
  }

  // Fallback: just take first word as command
  std::stringstream ss(belief);
  std::string first_word;
  ss >> first_word;
  return {first_word, ""};
}

CorrectionLearning::BeliefMatch
CorrectionLearning::find_belief(const std::string &description) {
  BeliefMatch result;
  auto [cmd, opt] = parse_belief(description);

  if (!model_.has_node(cmd)) {
    spdlog::warn("CorrectionLearning: no node for '{}'", cmd);
    return result;
  }

  // Search edges for matching options
  auto predictions = model_.predict(cmd);
  for (const auto &[target, edge] : predictions) {
    if (!opt.empty() && target.find(opt) != std::string::npos) {
      result.from = cmd;
      result.to = target;
      result.current_confidence = edge.probability();
      result.found = true;
      return result;
    }
  }

  // If no option match, return the first edge found
  if (!predictions.empty()) {
    result.from = cmd;
    result.to = predictions[0].first;
    result.current_confidence = predictions[0].second.probability();
    result.found = true;
  }

  return result;
}

void CorrectionLearning::penalize_belief(const std::string &from,
                                         const std::string &to,
                                         double penalty) {
  auto *edge = model_.get_edge(from, to);
  if (edge) {
    // Add failures to reduce confidence
    edge->beta += penalty;
    spdlog::info("CorrectionLearning: penalized '{}'->'{}' (p={:.3f})", from,
                 to, edge->probability());
  } else {
    // If edge doesn't exist, create one with low confidence
    model_.add_edge(from, to, "causes", ProvenanceType::USER_CORRECTION);
    auto *new_edge = model_.get_edge(from, to);
    if (new_edge) {
      new_edge->beta = 10.0; // Very low confidence
      new_edge->alpha = 1.0;
    }
  }
}

void CorrectionLearning::queue_verification(
    const std::string &command, const std::vector<std::string> &args) {
  // The verification gets queued in the observer's experiment queue
  // through the cognitive loop. This is a placeholder that logs the intent.
  spdlog::info("CorrectionLearning: would verify '{}' with {} args", command,
               args.size());
}

void CorrectionLearning::process_correction(const std::string &original_belief,
                                            const std::string &correction) {
  correction_count_++;
  spdlog::info("CorrectionLearning: processing correction #{}",
               correction_count_);

  // Find the belief in the causal graph
  auto match = find_belief(original_belief);
  if (match.found) {
    // Apply penalty to incorrect belief
    penalize_belief(match.from, match.to, 3.0);

    // If correction contains a new command, queue verification
    auto [new_cmd, new_opt] = parse_belief(correction);
    if (!new_cmd.empty() && new_cmd != match.from) {
      queue_verification(new_cmd, {new_opt});
    }

    // Store the correction episode
    Episode episode;
    episode.intent.type = "correction";
    episode.intent.raw_text = correction;
    episode.action.command = match.from;
    episode.context = "user_correction";
    episode.learning_delta =
        "correction: " + correction + " (penalized by 3.0)";

    memory_.store(episode);
  } else {
    spdlog::warn("CorrectionLearning: could not find belief '{}' in graph",
                 original_belief);
  }
}

} // namespace neaigon