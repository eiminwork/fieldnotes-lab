#include "learning/chain_learner.hpp"
#include <algorithm>
#include <map>
#include <set>
#include <spdlog/spdlog.h>

namespace neaigon {

ChainLearner::ChainLearner(CausalModel &model, PatternMemory *memory)
    : model_(model), memory_(memory) {
  spdlog::info("ChainLearner created");
}

bool ChainLearner::all_verified(const std::vector<std::string> &cmds,
                                double min_prob) {
  for (const auto &cmd : cmds) {
    std::string base = cmd.substr(0, cmd.find(' '));
    if (!model_.has_node(base))
      return false;
    auto predictions = model_.predict(base);
    bool verified = false;
    for (const auto &[_, edge] : predictions) {
      if (edge.probability() >= min_prob) {
        verified = true;
        break;
      }
    }
    if (!verified)
      return false;
  }
  return true;
}

std::vector<std::string> ChainLearner::discover_sequential_chains() {
  std::vector<std::string> discovered;

  // Phase 3: Mine sequential chains from the causal graph instead of
  // using hardcoded patterns. We analyze the edge structure:
  // - Commands that share concept nodes (same domain)
  // - Commands that appear in episode chains (one's output feeds another's
  // input)
  // - Documented usage patterns from man pages (e.g., "see also" sections)

  auto commands = model_.get_commands();
  if (commands.size() < 2)
    return discovered;

  // Group commands by shared concept/object nodes in the graph
  std::map<std::string, std::vector<std::string>> domain_commands;

  for (const auto &cmd : commands) {
    auto edges = model_.get_edges(cmd);
    if (edges) {
      for (const auto &[target, edge] : *edges) {
        // Group by shared concepts or documentation domains
        if (target.find("concept:") == 0 || target.find("object:") == 0 ||
            target.find("verb:") == 0) {
          // Only consider edges with reasonable probability
          if (edge.probability() > 0.3) {
            domain_commands[target].push_back(cmd);
          }
        }
      }
    }
  }

  // For each domain with 3+ commands, create sequential chains
  for (const auto &[domain, cmds] : domain_commands) {
    if (cmds.size() >= 3) {
      // Use up to 4 commands in the chain
      std::vector<std::string> steps;
      for (size_t i = 0; i < std::min(size_t(4), cmds.size()); ++i) {
        steps.push_back(cmds[i]);
      }

      if (steps.size() >= 2) {
        DiscoveredChain chain;
        chain.id = "chain:sequential:mined_" + std::to_string(chains_.size());
        // Extract a human-readable name from the domain
        std::string domain_name = domain;
        if (domain_name.find("concept:") == 0)
          domain_name = domain_name.substr(8);
        else if (domain_name.find("object:") == 0)
          domain_name = domain_name.substr(7);
        else if (domain_name.find("verb:") == 0)
          domain_name = domain_name.substr(5);
        chain.description = "Sequential workflow: " + domain_name;
        chain.steps = steps;
        chain.type = "sequential";
        chain.confidence = 0.5 + (all_verified(steps) ? 0.2 : 0.0);
        chains_.push_back(chain);
        discovered.push_back(chain.description);
        stats_.sequential_chains++;
      }
    }
  }

  spdlog::info("ChainLearner: discovered {} sequential chains from graph "
               "analysis",
               stats_.sequential_chains);
  return discovered;
}

std::vector<std::string> ChainLearner::discover_parallel_alternatives() {
  std::vector<std::string> discovered;

  // Phase 3: Mine parallel alternatives from the graph by finding
  // commands that share similar option structures or documentation
  // patterns (they likely serve similar purposes).
  auto commands = model_.get_commands();
  if (commands.size() < 2)
    return discovered;

  // Map options to commands that support them
  std::map<std::string, std::set<std::string>> option_to_cmds;
  for (const auto &cmd : commands) {
    auto edges = model_.get_edges(cmd);
    if (edges) {
      for (const auto &[target, _] : *edges) {
        // Look for option-like edges
        if (target.find("--") != std::string::npos) {
          std::string opt = target.substr(target.rfind(" --"));
          option_to_cmds[opt].insert(cmd);
        }
        // Also group by concept nodes
        if (target.find("object:") == 0) {
          option_to_cmds["obj:" + target].insert(cmd);
        }
      }
    }
  }

  // Find groups of commands that share the same options
  for (const auto &[opt, cmds] : option_to_cmds) {
    if (cmds.size() >= 2) {
      std::vector<std::string> alternatives(cmds.begin(), cmds.end());

      DiscoveredChain chain;
      chain.id = "chain:parallel:mined_" + std::to_string(chains_.size());
      std::string opt_name = opt;
      if (opt_name.find("obj:object:") == 0)
        opt_name = opt_name.substr(11);
      else if (opt_name.find("obj:") == 0)
        opt_name = opt_name.substr(4);
      chain.description = "Alternatives for '" + opt_name + "': ";
      for (size_t i = 0; i < alternatives.size(); i++) {
        if (i > 0)
          chain.description += " OR ";
        chain.description += alternatives[i];
      }
      chain.steps = alternatives;
      chain.type = "parallel";
      chain.confidence = 0.5;
      chains_.push_back(chain);
      discovered.push_back(chain.description);
      stats_.parallel_alternatives++;
    }
  }

  spdlog::info("ChainLearner: discovered {} parallel alternatives from graph",
               stats_.parallel_alternatives);
  return discovered;
}

std::vector<std::string> ChainLearner::discover_pipeline_patterns() {
  std::vector<std::string> discovered;

  // Phase 3: Mine pipeline patterns from the causal graph.
  // Find pairs of compatible commands by looking at their documentation
  // patterns — commands that share object types are likely pipable.
  auto commands = model_.get_commands();
  if (commands.size() < 2)
    return discovered;

  // Map objects to commands that process them
  std::map<std::string, std::vector<std::string>> object_cmds;
  for (const auto &cmd : commands) {
    auto edges = model_.get_edges(cmd);
    if (edges) {
      for (const auto &[target, _] : *edges) {
        if (target.find("object:") == 0) {
          object_cmds[target].push_back(cmd);
        }
      }
    }
  }

  // For each object with 2+ commands, create pipeline chains
  for (const auto &[object_key, cmds] : object_cmds) {
    if (cmds.size() >= 3) {
      std::vector<std::string> steps;
      for (size_t i = 0; i < std::min(size_t(4), cmds.size()); ++i) {
        steps.push_back(cmds[i]);
      }

      if (steps.size() >= 2) {
        DiscoveredChain chain;
        chain.id = "chain:pipeline:mined_" + std::to_string(chains_.size());
        std::string obj_name = object_key;
        if (obj_name.find("object:") == 0)
          obj_name = obj_name.substr(7);
        chain.description = "Pipeline: ";
        for (size_t i = 0; i < steps.size(); i++) {
          if (i > 0)
            chain.description += " | ";
          chain.description += steps[i];
        }
        chain.steps = steps;
        chain.type = "pipeline";
        chain.confidence = 0.5 + (all_verified(steps) ? 0.15 : 0.0);
        chains_.push_back(chain);
        discovered.push_back(chain.description);
        stats_.pipeline_patterns++;
      }
    }
  }

  spdlog::info(
      "ChainLearner: discovered {} pipeline patterns from graph analysis",
      stats_.pipeline_patterns);
  return discovered;
}

std::vector<ChainLearner::DiscoveredChain>
ChainLearner::best_chains(size_t n) const {
  std::vector<DiscoveredChain> sorted = chains_;
  std::sort(sorted.begin(), sorted.end(),
            [](const DiscoveredChain &a, const DiscoveredChain &b) {
              return a.confidence > b.confidence;
            });
  if (sorted.size() > n)
    sorted.resize(n);
  return sorted;
}

std::vector<std::string>
ChainLearner::suggest_related_commands(const std::string &cmd) const {
  std::vector<std::string> related;
  std::string lower = cmd;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  for (const auto &chain : chains_) {
    bool found = false;
    for (const auto &step : chain.steps) {
      std::string s = step.substr(0, step.find(' '));
      std::transform(s.begin(), s.end(), s.begin(), ::tolower);
      if (s == lower) {
        found = true;
        break;
      }
    }
    if (found) {
      for (const auto &step : chain.steps) {
        std::string s = step.substr(0, step.find(' '));
        std::transform(s.begin(), s.end(), s.begin(), ::tolower);
        if (s != lower)
          related.push_back(step);
      }
    }
  }
  return related;
}

void ChainLearner::discover_all() {
  spdlog::info("ChainLearner: discovering all patterns from graph...");
  discover_sequential_chains();
  discover_parallel_alternatives();
  discover_pipeline_patterns();
  mine_from_episodes();
  store_chains_in_graph();
}

void ChainLearner::mine_from_episodes() {
  if (!memory_)
    return;

  auto episodes = memory_->recent(50);
  std::vector<std::string> successful_cmds;
  std::map<std::pair<std::string, std::string>, int> pair_counts;

  for (const auto &ep : episodes) {
    if (ep.observation.exit_code == 0 && !ep.action.command.empty()) {
      successful_cmds.push_back(ep.action.command);
    }
  }

  for (size_t i = 1; i < successful_cmds.size(); ++i) {
    auto key = std::make_pair(successful_cmds[i - 1], successful_cmds[i]);
    pair_counts[key]++;
  }

  for (const auto &[pair, count] : pair_counts) {
    if (count >= 2) {
      DiscoveredChain chain;
      chain.id = "chain:episodic:" + pair.first + "_to_" + pair.second;
      chain.description = "Episodic chain: " + pair.first + " -> " + pair.second;
      chain.steps = {pair.first, pair.second};
      chain.type = "sequential";
      chain.confidence = std::min(1.0, 0.3 + count * 0.1);
      chain.observation_count = count;
      chains_.push_back(chain);
      stats_.sequential_chains++;
      stats_.episodic_chains++;
    }
  }

  spdlog::info("ChainLearner: mined {} episodic chains from {} episodes",
               stats_.episodic_chains, episodes.size());
}

void ChainLearner::store_chains_in_graph() {
  for (auto &chain : chains_) {
    // Estimate observation count from graph edges
    int obs = 0;
    for (const auto &step : chain.steps) {
      std::string base = step.substr(0, step.find(' '));
      auto *edges = model_.get_edges(base);
      if (edges) {
        for (const auto &[_, edge] : *edges) {
          obs += static_cast<int>(edge.alpha + edge.beta);
        }
      }
    }
    chain.observation_count = obs;
    if (obs > 0)
      chain.confidence = std::min(1.0, chain.confidence + obs * 0.01);

    std::string pattern_node = "pattern:" + chain.id;
    model_.ensure_node(pattern_node, NodeType::CONCEPT,
                       "chain: " + chain.description);
    model_.mark_verified(pattern_node);

    for (const auto &step : chain.steps) {
      std::string base = step.substr(0, step.find(' '));
      if (model_.has_node(base)) {
        model_.add_edge(base, pattern_node, "chained_with", ProvenanceType::PATTERN_INFERRED);
      }
    }

    spdlog::debug("ChainLearner: stored '{}' (conf={:.2f}, obs={})", chain.id,
                  chain.confidence, chain.observation_count);
  }

  spdlog::info("ChainLearner: stored {} chains in causal graph",
               chains_.size());
}

} // namespace neaigon