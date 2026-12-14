#include "learning/counterfactual.hpp"
#include "learning/curriculum.hpp"
#include <algorithm>
#include <cmath>
#include <map>
#include <random>
#include <set>
#include <spdlog/spdlog.h>

namespace neaigon {

CounterfactualEngine::CounterfactualEngine(CausalModel &model,
                                           ExperimentQueue &exp_queue,
                                           Curriculum *curr)
    : model_(model), exp_queue_(exp_queue), curr_(curr) {
  spdlog::info("CounterfactualEngine created");
}

bool CounterfactualEngine::has_verified_edges(const std::string &node,
                                              double min_prob) {
  auto predictions = model_.predict(node);
  int verified = 0;
  for (const auto &[_, edge] : predictions) {
    if (edge.probability() >= min_prob)
      verified++;
  }
  return verified >= 2;
}

std::vector<std::pair<std::string, std::string>>
CounterfactualEngine::find_inverse_candidates() {
  std::vector<std::pair<std::string, std::string>> candidates;

  // Phase 3: Mine inverse candidates from the causal graph instead of
  // using a hardcoded list. We search for commands that:
  // 1. Share documentation patterns (opposite verbs like create/delete,
  //    add/remove, start/stop, build/clean, zip/unzip)
  // 2. Have opposite effects on the same file types / resources
  // 3. Appear in similar contexts but with opposite outcomes

  auto commands = model_.get_commands();
  std::set<std::string> cmd_set(commands.begin(), commands.end());

  // Define verb pairs that suggest inverse relationships
  static const std::vector<std::pair<std::string, std::string>> verb_pairs = {
      {"mkdir", "rmdir"},
      {"create", "delete"},
      {"add", "remove"},
      {"install", "uninstall"},
      {"start", "stop"},
      {"enable", "disable"},
      {"compress", "decompress"},
      {"zip", "unzip"},
      {"gz", "gunzip"},
      {"tar", "untar"},
      {"load", "unload"},
      {"mount", "umount"},
      {"pause", "resume"},
      {"lock", "unlock"},
      {"hide", "show"},
      {"open", "close"},
      {"push", "pop"},
      {"set", "unset"},
      {"export", "unexport"},
      {"link", "unlink"},
      {"build", "clean"},
      {"encrypt", "decrypt"},
      {"encode", "decode"},
      {"serialize", "deserialize"},
      {"import", "export"},
  };

  for (const auto &[verb_a, verb_b] : verb_pairs) {
    // Find commands matching each verb
    for (const auto &cmd : commands) {
      std::string lower = cmd;
      std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

      // Check if command starts with or contains the verb
      bool matches_a = (lower.find(verb_a) == 0 ||
                        lower.find(verb_a + " ") != std::string::npos);
      bool matches_b = (lower.find(verb_b) == 0 ||
                        lower.find(verb_b + " ") != std::string::npos);

      if (matches_a) {
        // Look for potential inverse: same base command with opposite verb
        std::string base = cmd;
        if (base.find(verb_a) == 0) {
          base.replace(0, verb_a.length(), verb_b);
        }
        if (cmd_set.count(base) && model_.has_node(cmd) &&
            model_.has_node(base)) {
          candidates.push_back({cmd, base});
        }
      }
      if (matches_b) {
        std::string base = cmd;
        if (base.find(verb_b) == 0) {
          base.replace(0, verb_b.length(), verb_a);
        }
        if (cmd_set.count(base) && model_.has_node(cmd) &&
            model_.has_node(base)) {
          candidates.push_back({cmd, base});
        }
      }
    }
  }

  // Remove duplicates
  std::set<std::pair<std::string, std::string>> unique(candidates.begin(),
                                                       candidates.end());
  candidates.assign(unique.begin(), unique.end());

  spdlog::info("Counterfactual: mined {} inverse candidates from graph",
               candidates.size());
  return candidates;
}

std::vector<std::pair<std::string, std::string>>
CounterfactualEngine::find_analogy_candidates() {
  std::vector<std::pair<std::string, std::string>> candidates;
  // Find commands that share options
  std::map<std::string, std::vector<std::string>> option_to_commands;
  for (const auto &cmd : model_.get_commands()) {
    auto predictions = model_.predict(cmd);
    for (const auto &[target, _] : predictions) {
      if (target.find(" --") != std::string::npos) {
        std::string opt = target.substr(target.rfind(" --"));
        option_to_commands[opt].push_back(cmd);
      }
    }
  }
  // Find pairs sharing options
  for (const auto &[opt, cmds] : option_to_commands) {
    for (size_t i = 0; i < cmds.size(); i++) {
      for (size_t j = i + 1; j < cmds.size(); j++) {
        candidates.push_back({cmds[i], cmds[j]});
      }
    }
  }
  return candidates;
}

std::vector<Experiment> CounterfactualEngine::generate_inverse_experiments() {
  std::vector<Experiment> experiments;
  auto candidates = find_inverse_candidates();

  for (const auto &[cmd_a, cmd_b] : candidates) {
    // Skip self-pairs
    if (cmd_a == cmd_b)
      continue;

    Experiment exp;
    exp.id = "counterfactual:inverse:" + cmd_a + "_vs_" + cmd_b;
    exp.description = "Test if '" + cmd_a + "' is inverse of '" + cmd_b + "'";
    exp.baseline_action.command = cmd_a;
    exp.option_action.command = cmd_b;
    exp.expected_effect = "reverse of " + cmd_a;
    exp.uncertainty = 0.8;
    exp.priority = 3;
    experiments.push_back(std::move(exp));
  }

  spdlog::info("Counterfactual: generated {} inverse experiments",
               experiments.size());
  return experiments;
}

std::vector<Experiment> CounterfactualEngine::generate_analogy_experiments() {
  std::vector<Experiment> experiments;
  auto candidates = find_analogy_candidates();

  for (const auto &[cmd_a, cmd_b] : candidates) {
    if (cmd_a == cmd_b)
      continue;
    Experiment exp;
    exp.id = "counterfactual:analogy:" + cmd_a + "_to_" + cmd_b;
    exp.description =
        "Analogy: does '" + cmd_a + "' option work on '" + cmd_b + "'?";
    exp.option_action.command = cmd_b;
    exp.baseline_action.command = cmd_a;
    exp.expected_effect = "similar output format";
    exp.uncertainty = 0.7;
    exp.priority = 2;
    experiments.push_back(std::move(exp));
  }

  spdlog::info("Counterfactual: generated {} analogy experiments",
               experiments.size());
  return experiments;
}

std::vector<Experiment>
CounterfactualEngine::generate_parameter_experiments() {
  std::vector<Experiment> experiments;

  for (const auto &cmd : model_.get_commands()) {
    auto *edges = model_.get_edges(cmd);
    if (!edges)
      continue;

    for (const auto &[target, edge] : *edges) {
      if (edge.provenance == ProvenanceType::DOCUMENTATION &&
          (target.find(" --") != std::string::npos ||
           target.find(" -") != std::string::npos)) {
        if (edge.alpha == 1.0 && edge.beta == 1.0) {
          Experiment exp;
          exp.id = "counterfactual:param:" + cmd + ":" + target;
          exp.description =
              "Test documented option '" + target + "' for '" + cmd + "'";
          exp.baseline_action.command = cmd;
          exp.option_action.command = cmd;
          size_t pos = target.find(' ');
          if (pos != std::string::npos)
            exp.option_action.args = {target.substr(pos + 1)};
          exp.expected_effect = "documented behavior";
          exp.uncertainty = 0.6;
          exp.priority = 2;
          experiments.push_back(std::move(exp));
        }
      }
    }
  }

  spdlog::info("Counterfactual: generated {} documented parameter experiments",
               experiments.size());
  return experiments;
}

std::vector<Experiment>
CounterfactualEngine::generate_composition_experiments() {
  std::vector<Experiment> experiments;

  // Phase 3: Mine pipelines from the causal graph instead of hardcoded list.
  // Find commands that have been used sequentially in episodes (via edge
  // analysis) or share common input/output file types.
  //
  // Strategy: For each command with verified edges, find other commands
  // that could pipe into it by looking for command pairs where one
  // command's output type matches another's input type.
  auto commands = model_.get_commands();
  if (commands.size() < 2)
    return experiments;

  // Build 2-command and 3-command pipeline candidates
  // by finding commands that share concept nodes
  std::map<std::string, std::vector<std::string>> concept_to_cmds;

  for (const auto &cmd : commands) {
    auto edges = model_.get_edges(cmd);
    if (edges) {
      for (const auto &[target, _] : *edges) {
        // Group by output types and concept nodes
        if (target.find("object:") == 0 || target.find("concept:") == 0) {
          concept_to_cmds[target].push_back(cmd);
        }
      }
    }
  }

  // Create pipeline experiments from concept-sharing command groups
  for (const auto &[concept_key, cmds] : concept_to_cmds) {
    if (cmds.size() >= 2) {
      // Create 2-command pipeline
      for (size_t i = 0; i < cmds.size() - 1; ++i) {
        Experiment exp;
        exp.id = "counterfactual:compose:" + cmds[i] + "_" + cmds[i + 1];
        exp.description = "Pipeline: " + cmds[i] + " | " + cmds[i + 1];
        exp.option_action.command = cmds[i];
        exp.expected_effect = "pipeline output";
        exp.uncertainty = 0.6;
        exp.priority = 2;
        experiments.push_back(std::move(exp));
      }
    }
  }

  spdlog::info("Counterfactual: generated {} composition experiments from "
               "graph analysis",
               experiments.size());
  return experiments;
}

std::vector<Experiment> CounterfactualEngine::generate_all() {
  pending_.clear();
  auto inv = generate_inverse_experiments();
  pending_.insert(pending_.end(), inv.begin(), inv.end());

  auto anal = generate_analogy_experiments();
  pending_.insert(pending_.end(), anal.begin(), anal.end());

  auto param = generate_parameter_experiments();
  pending_.insert(pending_.end(), param.begin(), param.end());

  auto comp = generate_composition_experiments();
  pending_.insert(pending_.end(), comp.begin(), comp.end());

  pending_.erase(
      std::remove_if(pending_.begin(), pending_.end(),
                     [this](const Experiment &exp) {
                       auto base_preds = model_.predict(exp.baseline_action.command);
                       auto opt_preds = model_.predict(exp.option_action.command);
                       double base_conf = 0.0;
                       for (const auto &[_, edge] : base_preds)
                         base_conf = std::max(base_conf, edge.probability());
                       double opt_conf = 0.0;
                       for (const auto &[_, edge] : opt_preds)
                         opt_conf = std::max(opt_conf, edge.probability());
                       return base_conf < 0.3 && opt_conf < 0.3;
                     }),
      pending_.end());

  stats_.total_hypotheses = pending_.size();
  spdlog::info("Counterfactual: generated {} total hypotheses",
               stats_.total_hypotheses);
  return pending_;
}

double CounterfactualEngine::information_gain(const Experiment &exp) {
  double gain = exp.uncertainty;
  if (curr_) {
    Curriculum::SkillNode skill;
    skill.id = exp.baseline_action.command.empty()
                   ? exp.option_action.command
                   : exp.baseline_action.command;
    double ev = curr_->compute_exploration_value(skill);
    gain *= (1.0 + ev);
  }
  if (exp.id.find("compose") != std::string::npos)
    gain *= 1.5;
  if (exp.uncertainty < 0.3)
    gain *= 0.5;
  return gain;
}

void CounterfactualEngine::queue_best_experiments(int n) {
  if (pending_.empty()) {
    generate_all();
  }

  std::sort(pending_.begin(), pending_.end(),
            [this](const Experiment &a, const Experiment &b) {
              return information_gain(a) > information_gain(b);
            });

  int queued = 0;
  for (auto &exp : pending_) {
    if (queued >= n)
      break;
    exp_queue_.enqueue(std::move(exp));
    queued++;
  }

  stats_.queued_experiments += queued;
  spdlog::info("Counterfactual: queued {} best experiments", queued);
}

} // namespace neaigon