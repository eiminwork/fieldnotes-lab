#include "goal_decomposer.hpp"
#include <algorithm>
#include <cmath>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

GoalDecomposer::GoalDecomposer(CausalModel &model, PatternMemory &memory)
    : model_(model), memory_(memory) {
  // === Phase 1: Seed minimal bootstrap patterns ===
  // These are the only 5 seed patterns — they provide initial capability
  // while the engine learns new patterns from episode sequences.
  seed_pattern("url_shortener", "Build a URL shortener",
               {{"db_schema", "Design and create the database schema"},
                {"api_design", "Design the REST API endpoints"},
                {"server_setup", "Set up the main server framework"},
                {"shorten_endpoint", "Implement the /shorten endpoint"},
                {"redirect_endpoint", "Implement the redirect handler"},
                {"stats_endpoint", "Add click statistics tracking"},
                {"tests", "Write integration tests"}});

  seed_pattern("cli_tool", "Build a CLI tool",
               {{"project_init", "Initialize the project structure"},
                {"arg_parse", "Add command-line argument parsing"},
                {"core_logic", "Implement the core functionality"},
                {"output_format", "Format and display output"},
                {"tests", "Write tests"}});

  seed_pattern("web_app", "Build a web application",
               {{"backend_setup", "Set up the backend framework"},
                {"database", "Configure database connection and models"},
                {"routes", "Implement API routes"},
                {"frontend", "Create the frontend interface"},
                {"auth", "Add authentication and authorization"},
                {"tests", "Write end-to-end tests"}});

  seed_pattern("api_service", "Build an API service",
               {{"project_init", "Initialize the API project"},
                {"models", "Define data models and schema"},
                {"endpoints", "Implement REST endpoints"},
                {"middleware", "Add middleware (auth, logging, rate-limit)"},
                {"docs", "Generate API documentation"},
                {"tests", "Write API tests"}});

  seed_pattern("data_pipeline", "Build a data processing pipeline",
               {{"ingest", "Set up data ingestion"},
                {"transform", "Implement data transformation logic"},
                {"validate", "Add data validation and quality checks"},
                {"output", "Configure data output and storage"},
                {"monitor", "Add pipeline monitoring"}});

  stats_.seeded_patterns = seeded_patterns_.size();

  spdlog::info("GoalDecomposer: initialized with {} seeded patterns + {} "
               "learned patterns (will learn from episodes)",
               seeded_patterns_.size(), learned_patterns_.size());
}

void GoalDecomposer::seed_pattern(
    const std::string &root_concept, const std::string &description,
    const std::vector<std::pair<std::string, std::string>> &sub_goals) {
  LearnedGoalPattern pattern;
  pattern.root_concept = root_concept;
  pattern.description = description;
  pattern.sub_goals = sub_goals;
  pattern.confidence = 0.7; // Seeded patterns start with higher confidence
  pattern.times_used = 0;
  pattern.verified = false;
  seeded_patterns_[root_concept] = pattern;
}

void GoalDecomposer::learn_pattern_from_episodes() {
  spdlog::info("GoalDecomposer: mining decomposition patterns from episodes");

  // Query pattern memory for goal-related episodes
  // Use recent() with a large limit (up to 1000 most recent episodes)
  auto episodes = memory_.recent(1000);
  if (episodes.empty()) {
    spdlog::info("GoalDecomposer: no episodes to mine patterns from");
    return;
  }

  // Filter episodes with goal-related contexts
  struct GoalEpisode {
    std::string goal_text;
    std::string sub_goal_id;
    std::string sub_goal_desc;
    bool success;
  };
  std::vector<GoalEpisode> goal_eps;

  for (const auto &ep : episodes) {
    if (ep.context.find("goal") != std::string::npos) {
      GoalEpisode ge;
      ge.goal_text = ep.intent.raw_text;
      ge.sub_goal_id = ep.intent.tool;
      ge.sub_goal_desc = ep.learning_delta;
      ge.success = (ep.observation.exit_code == 0 ||
                    ep.learning_delta.find("completed") != std::string::npos);
      goal_eps.push_back(ge);
    }
  }

  if (goal_eps.empty()) {
    spdlog::info("GoalDecomposer: no goal episodes found yet");
    return;
  }

  // Group episodes by similar goal text using word similarity
  struct GroupedPattern {
    std::string root_intent;
    std::vector<GoalEpisode> members;
    double avg_confidence;
  };
  std::vector<GroupedPattern> groups;

  for (const auto &ge : goal_eps) {
    // Try to find a matching group
    bool added = false;
    for (auto &group : groups) {
      double sim = word_similarity(group.root_intent, ge.goal_text);
      if (sim > 0.3) { // Threshold for same category
        group.members.push_back(ge);
        added = true;
        break;
      }
    }
    if (!added) {
      GroupedPattern gp;
      gp.root_intent = ge.goal_text;
      gp.members.push_back(ge);
      gp.avg_confidence = 0.5;
      groups.push_back(gp);
    }
  }

  // Convert groups to learned patterns
  int new_patterns = 0;
  for (const auto &group : groups) {
    // Deduplicate sub-goal descriptions
    std::set<std::string> seen_descs;
    std::vector<std::pair<std::string, std::string>> sub_goals;

    for (const auto &member : group.members) {
      std::string desc = member.sub_goal_desc;
      if (!desc.empty() && seen_descs.find(desc) == seen_descs.end()) {
        seen_descs.insert(desc);
        std::string id = "learned:" + member.sub_goal_id;
        sub_goals.emplace_back(id, desc);
      }
    }

    // Only add if we found meaningful sub-goals
    if (sub_goals.size() >= 2) {
      LearnedGoalPattern pattern;
      pattern.root_intent = group.root_intent;
      pattern.root_concept = normalize_concept(group.root_intent);
      pattern.description = group.root_intent;
      pattern.sub_goals = sub_goals;
      pattern.confidence = group.avg_confidence;
      pattern.times_used = 0;

      // Avoid duplicating existing patterns
      bool duplicate = false;
      for (const auto &existing : learned_patterns_) {
        if (word_similarity(existing.root_intent, pattern.root_intent) > 0.6) {
          duplicate = true;
          break;
        }
      }

      if (!duplicate) {
        learned_patterns_.push_back(pattern);
        store_pattern_in_graph(pattern);
        new_patterns++;
        spdlog::info("GoalDecomposer: learned new decomposition pattern "
                     "'{}' with {} sub-goals",
                     pattern.root_intent, pattern.sub_goals.size());
      }
    }
  }

  stats_.learned_patterns = learned_patterns_.size();
  spdlog::info("GoalDecomposer: mined {} new patterns from {} episodes "
               "(total patterns: {} seeded + {} learned)",
               new_patterns, goal_eps.size(), seeded_patterns_.size(),
               learned_patterns_.size());
}

void GoalDecomposer::store_pattern_in_graph(const LearnedGoalPattern &pattern) {
  std::string concept_node = "concept:decomposition:" + pattern.root_concept;

  // Avoid duplicates
  if (model_.has_node(concept_node))
    return;

  model_.add_node(concept_node, NodeType::CONCEPT,
                  "Goal decomposition: " + pattern.description, true, false);

  // Store each sub-goal as a related concept
  for (const auto &[sub_id, sub_desc] : pattern.sub_goals) {
    std::string sub_node = concept_node + "/" + sub_id;
    model_.add_node(sub_node, NodeType::CONCEPT, sub_desc, true, false);
    model_.add_edge(concept_node, sub_node, "sub_goal", ProvenanceType::PATTERN_INFERRED);
  }

  // Store as an episode
  Intent intent;
  intent.type = "goal_pattern";
  intent.tool = pattern.root_concept;
  intent.raw_text = pattern.root_intent;

  Episode episode;
  episode.intent = intent;
  episode.context = "learned_decomposition";
  episode.learning_delta = "learned_pattern:" + pattern.root_concept + ":" +
                           std::to_string(pattern.sub_goals.size()) + "_steps";
  memory_.store(episode);
}

std::shared_ptr<GoalNode>
GoalDecomposer::make_node(const std::string &id,
                          const std::string &description) {
  auto node = std::make_shared<GoalNode>();
  node->id = id;
  node->description = description;
  node->status = GoalStatus::PENDING;
  return node;
}

void GoalDecomposer::register_node(const std::shared_ptr<GoalNode> &node) {
  all_nodes_[node->id] = node;
}

const LearnedGoalPattern *
GoalDecomposer::find_best_pattern(const std::string &goal_description) const {
  std::string lower = goal_description;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  double best_score = 0.0;
  const LearnedGoalPattern *best = nullptr;

  // First check seeded patterns (keyword matching)
  auto check_keyword = [&](const std::string &key, const std::string &keywords,
                           const LearnedGoalPattern &pattern) -> void {
    if (lower.find(keywords) != std::string::npos) {
      double score = 0.8;
      if (lower.find("build") != std::string::npos ||
          lower.find("create") != std::string::npos ||
          lower.find("make") != std::string::npos) {
        score = 0.9;
      }
      if (score > best_score) {
        best_score = score;
        best = &pattern;
      }
    }
  };

  // Check seeded patterns by keyword
  for (const auto &[key, pattern] : seeded_patterns_) {
    if (key == "url_shortener") {
      check_keyword(key, "url shortener", pattern);
    } else if (key == "cli_tool") {
      check_keyword(key, "cli", pattern);
    } else if (key == "web_app") {
      check_keyword(key, "web app", pattern);
    } else if (key == "api_service") {
      check_keyword(key, "api", pattern);
    } else if (key == "data_pipeline") {
      check_keyword(key, "pipeline", pattern);
    }
  }

  // Then check learned patterns (word similarity based)
  for (const auto &pattern : learned_patterns_) {
    double sim = word_similarity(pattern.root_intent, goal_description);
    if (sim > 0.4 && sim > best_score) {
      best_score = sim;
      best = &pattern;
    }
  }

  return best;
}

std::string
GoalDecomposer::normalize_concept(const std::string &description) const {
  std::string lower = description;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Remove common stop words
  static const std::vector<std::string> stop_words = {
      "build", "a",  "an",     "the",   "create", "make", "write", "for",
      "that",  "of", "and",    "to",    "in",     "with", "on",    "by",
      "from",  "at", "simple", "basic", "new",    "app",  "tool",  "service"};

  std::string result;
  std::stringstream ss(lower);
  std::string word;
  while (ss >> word) {
    // Skip stop words
    if (std::find(stop_words.begin(), stop_words.end(), word) !=
        stop_words.end()) {
      continue;
    }
    // Remove trailing punctuation
    while (!word.empty() && std::ispunct(word.back())) {
      word.pop_back();
    }
    if (!word.empty()) {
      if (!result.empty())
        result += "_";
      result += word;
    }
  }

  if (result.empty())
    result = "goal_" + std::to_string(std::hash<std::string>{}(lower) % 10000);
  return result;
}

double GoalDecomposer::word_similarity(const std::string &a,
                                       const std::string &b) const {
  // Tokenize both strings
  auto tokenize = [](const std::string &s) -> std::set<std::string> {
    std::set<std::string> tokens;
    std::stringstream ss(s);
    std::string word;
    while (ss >> word) {
      std::transform(word.begin(), word.end(), word.begin(), ::tolower);
      // Remove punctuation
      while (!word.empty() && std::ispunct(word.back()))
        word.pop_back();
      if (word.size() > 2) { // Skip very short words
        tokens.insert(word);
      }
    }
    return tokens;
  };

  auto tokens_a = tokenize(a);
  auto tokens_b = tokenize(b);

  if (tokens_a.empty() || tokens_b.empty())
    return 0.0;

  // Compute Jaccard similarity
  std::set<std::string> intersection;
  std::set_intersection(tokens_a.begin(), tokens_a.end(), tokens_b.begin(),
                        tokens_b.end(),
                        std::inserter(intersection, intersection.begin()));

  std::set<std::string> union_set;
  std::set_union(tokens_a.begin(), tokens_a.end(), tokens_b.begin(),
                 tokens_b.end(), std::inserter(union_set, union_set.begin()));

  return static_cast<double>(intersection.size()) / union_set.size();
}

std::shared_ptr<GoalNode>
GoalDecomposer::decompose(const std::string &goal_description) {
  stats_.total_decompositions++;

  // Step 1: Try to find a matching pattern (seeded or learned)
  const LearnedGoalPattern *matched = find_best_pattern(goal_description);

  // Create root node
  std::string concept_key =
      matched ? matched->root_concept : normalize_concept(goal_description);
  std::string root_id = "goal:" + concept_key;
  auto root =
      make_node(root_id, matched ? matched->description : goal_description);
  register_node(root);

  if (matched) {
    stats_.pattern_matches++;
    spdlog::info("GoalDecomposer: matched pattern '{}' for '{}'",
                 matched->root_concept, goal_description);
    // Clang-tidy doesn't like modifying in const match — use const_cast
    const_cast<LearnedGoalPattern *>(matched)->times_used++;

    for (const auto &[sub_id, sub_desc] : matched->sub_goals) {
      auto child = make_node(root_id + "/" + sub_id, sub_desc);
      register_node(child);
      root->children.push_back(child);

      // Find commands that could satisfy this sub-goal from the causal graph
      auto commands = find_commands_for_concept(sub_desc);
      if (!commands.empty()) {
        child->action_command = commands[0];
        child->evidence.push_back("Found command: " + commands[0]);
      }
    }
  } else {
    stats_.single_step_fallbacks++;
    spdlog::info("GoalDecomposer: no pattern matched for '{}', using "
                 "single-step fallback",
                 goal_description);

    // No pattern matched — create a simple single-step goal
    auto child =
        make_node(root_id + "/implement", "Implement " + goal_description);
    register_node(child);
    root->children.push_back(child);

    // Try to find any relevant command
    auto commands = find_commands_for_concept(goal_description);
    if (!commands.empty()) {
      child->action_command = commands[0];
    }
  }

  // Periodically try to learn from episodes
  cycle_counter_++;
  if (cycle_counter_ % 10 == 0) {
    learn_pattern_from_episodes();
  }

  // Update match rate
  stats_.match_rate = stats_.total_decompositions > 0
                          ? static_cast<double>(stats_.pattern_matches) /
                                stats_.total_decompositions
                          : 0.0;

  spdlog::info(
      "GoalDecomposer: decomposed '{}' into {} sub-goals (match_rate={:.1f}%)",
      goal_description, root->children.size(), stats_.match_rate * 100);
  return root;
}

std::shared_ptr<GoalNode>
GoalDecomposer::decompose_intent(const Intent &intent) {
  if (!intent.raw_text.empty()) {
    return decompose(intent.raw_text);
  }
  std::string combined = intent.tool;
  for (const auto &p : intent.parameters) {
    combined += " " + p;
  }
  return decompose(combined);
}

std::shared_ptr<GoalNode>
GoalDecomposer::next_actionable(const std::shared_ptr<GoalNode> &root) {
  if (!root)
    return nullptr;

  // If this node is PENDING and has no children, it's actionable
  if (root->status == GoalStatus::PENDING && root->children.empty()) {
    return root;
  }

  // DFS for the first actionable child
  for (const auto &child : root->children) {
    auto result = next_actionable(child);
    if (result)
      return result;
  }

  // If all children are done but this isn't marked, return this
  bool all_done = true;
  for (const auto &child : root->children) {
    if (child->status != GoalStatus::VERIFIED &&
        child->status != GoalStatus::FAILED) {
      all_done = false;
      break;
    }
  }
  if (all_done && root->status == GoalStatus::PENDING) {
    return root;
  }

  return nullptr;
}

void GoalDecomposer::mark_completed(const std::string &node_id, bool success) {
  auto it = all_nodes_.find(node_id);
  if (it == all_nodes_.end() || it->second.expired())
    return;

  auto node = it->second.lock();
  node->status = success ? GoalStatus::VERIFIED : GoalStatus::FAILED;
  node->confidence = success ? 0.9 : 0.1;

  spdlog::info("GoalDecomposer: node '{}' marked as {} (success={})", node_id,
               success ? "VERIFIED" : "FAILED", success);

  // Store as episode
  Episode episode;
  Intent intent;
  intent.type = "goal_completion";
  intent.tool = node_id;
  intent.raw_text = node->description;
  episode.intent = intent;
  episode.context = "goal_completion";
  episode.learning_delta =
      success ? "goal_completed:" + node_id : "goal_failed:" + node_id;
  memory_.store(episode);
}

void GoalDecomposer::mark_failed(const std::string &node_id,
                                 const std::string &reason) {
  mark_completed(node_id, false);
}

json GoalDecomposer::to_json(const std::shared_ptr<GoalNode> &root) const {
  if (!root)
    return json::object();
  return root->to_json();
}

std::shared_ptr<GoalNode> GoalDecomposer::from_json(const json &j) {
  auto node = std::make_shared<GoalNode>(GoalNode::from_json(j));
  return node;
}

std::vector<std::string> GoalDecomposer::list_patterns() const {
  std::vector<std::string> result;

  // List seeded patterns
  for (const auto &[key, pattern] : seeded_patterns_) {
    std::string entry = "[seeded:" + key + "] " + pattern.description + " (" +
                        std::to_string(pattern.sub_goals.size()) + " steps)";
    result.push_back(entry);
  }

  // List learned patterns
  for (const auto &pattern : learned_patterns_) {
    std::string entry =
        "[learned:" + pattern.root_concept + "] " + pattern.description + " (" +
        std::to_string(pattern.sub_goals.size()) +
        " steps, conf=" + std::to_string((int)(pattern.confidence * 100)) +
        "%, used=" + std::to_string(pattern.times_used) + ")";
    result.push_back(entry);
  }

  return result;
}

std::vector<std::string>
GoalDecomposer::find_commands_for_concept(const std::string &concept_key) {
  std::vector<std::string> results;
  std::string lower = concept_key;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Search causal graph for commands with matching concepts
  for (const auto &cmd : model_.get_commands()) {
    std::string cmd_lower = cmd;
    std::transform(cmd_lower.begin(), cmd_lower.end(), cmd_lower.begin(),
                   ::tolower);

    // Check command name matches the concept
    if (lower.find(cmd_lower) != std::string::npos ||
        cmd_lower.find(lower) != std::string::npos) {
      results.push_back(cmd);
      continue;
    }

    // Check via outgoing edges from the command
    auto edges = model_.get_edges(cmd);
    if (edges) {
      for (const auto &[target, _] : *edges) {
        if (target.find("verb:") == 0 || target.find("object:") == 0) {
          std::string target_lower = target;
          std::transform(target_lower.begin(), target_lower.end(),
                         target_lower.begin(), ::tolower);
          if (target_lower.find(lower) != std::string::npos) {
            results.push_back(cmd);
            break;
          }
        }
      }
    }
  }

  return results;
}

// -------------------------------------------------------------------
// GoalNode JSON serialization
// -------------------------------------------------------------------
json GoalNode::to_json() const {
  json j;
  j["id"] = id;
  j["description"] = description;
  j["status"] = static_cast<int>(status);
  j["confidence"] = confidence;
  j["action_command"] = action_command;
  j["action_args"] = action_args;
  j["evidence"] = evidence;

  j["children"] = json::array();
  for (const auto &child : children) {
    j["children"].push_back(child->to_json());
  }
  return j;
}

GoalNode GoalNode::from_json(const json &j) {
  GoalNode node;
  node.id = j.value("id", "");
  node.description = j.value("description", "");
  node.status = static_cast<GoalStatus>(j.value("status", 0));
  node.confidence = j.value("confidence", 0.0);
  node.action_command = j.value("action_command", "");
  node.action_args = j.value("action_args", std::vector<std::string>{});
  node.evidence = j.value("evidence", std::vector<std::string>{});

  if (j.contains("children") && j["children"].is_array()) {
    for (const auto &cj : j["children"]) {
      auto child = std::make_shared<GoalNode>(GoalNode::from_json(cj));
      node.children.push_back(child);
    }
  }

  return node;
}

} // namespace neaigon