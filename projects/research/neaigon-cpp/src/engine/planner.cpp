#include "planner.hpp"
#include "learning/curriculum.hpp"
#include "learning/negative_knowledge.hpp"
#include <algorithm>
#include <cstdlib>
#include <fstream>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

// Bootstrap: 20 common commands to explore first
static const std::vector<std::string> k_bootstrap = {
    "ls",   "cat",  "grep", "find", "mkdir", "touch",  "python3",
    "perl", "bash", "curl", "wget", "git",   "docker", "apt",
    "pip3", "npm",  "make", "tar",  "ssh",   "man"};

const std::vector<std::string> &Planner::bootstrap_commands() {
  return k_bootstrap;
}

Planner::Planner(CausalModel &model, PatternMemory &memory)
    : model_(model), memory_(memory) {
  // Initialize meta-causal strategy records
  strategy_records_ = {
      {0, "bootstrap", 0, 0},           {1, "priority_queue", 0, 0},
      {2, "undiscovered_path", 0, 0},   {3, "most_uncertain_edge", 0, 0},
      {4, "curriculum_priority", 0, 0}, {5, "random_undiscovered", 0, 0},
      {6, "least_observed", 0, 0},      {7, "lowest_cost", 0, 0},
  };
  spdlog::info("Planner created");
}

void Planner::record_strategy_outcome(int strategy_id, bool success) {
  for (auto &sr : strategy_records_) {
    if (sr.strategy_id == strategy_id) {
      sr.uses++;
      if (success)
        sr.successes++;
      spdlog::debug("Planner: strategy {} ({}) recorded {} (rate={:.1f}%)",
                    strategy_id, sr.name, success ? "success" : "failure",
                    sr.success_rate() * 100);
      return;
    }
  }
}

Action Planner::plan(const Intent &intent) {
  Action action;
  action.command = intent.tool;
  action.args = intent.parameters;
  if (intent.tool.empty()) {
    return suggest_experiment();
  }
  spdlog::debug("Planner: user intent -> '{}'", intent.tool);
  return action;
}

Action Planner::suggest_experiment() {
  Action action;

  // ---- Strategy 0: Bootstrap commands (tuned) ----
  // Bootstrap is rate-limited: only used when < 80% of bootstrap explored
  // or when more than 50 cycles have elapsed since last bootstrap attempt.
  static int bootstrap_cycle = 0;
  static int bootstrap_last_use = 0;
  bootstrap_cycle++;
  int unexplored = 0;
  for (const auto &cmd : k_bootstrap) {
    if (!is_broken(cmd) && !is_missing(cmd) && !model_.has_node(cmd))
      unexplored++;
  }
  double bootstrap_completion =
      1.0 - static_cast<double>(unexplored) / k_bootstrap.size();
  bool use_bootstrap = (bootstrap_completion < 0.8) ||
                       (bootstrap_cycle - bootstrap_last_use > 50);
  if (use_bootstrap) {
    for (const auto &cmd : k_bootstrap) {
      if (is_broken(cmd) || is_missing(cmd) ||
          (negative_knowledge_ && negative_knowledge_->has_any_refuted(cmd)))
        continue;
      if (!model_.has_node(cmd)) {
        action.command = cmd;
        action.args = {"--help"};
        mark_help_tried(cmd);
        bootstrap_last_use = bootstrap_cycle;
        spdlog::info("Planner: bootstrap: trying '{} --help' ({}/{} explored)",
                     cmd, static_cast<int>(k_bootstrap.size() - unexplored),
                     static_cast<int>(k_bootstrap.size()));
        return action;
      }
    }
  }

  // ---- Strategy 1: Priority queue (confirmed existing commands) ----
  // Build priority queue from confirmed commands that aren't fully explored
  if (!priority_queue_built_) {
    priority_queue_.clear();
    for (const auto &cmd : confirmed_commands_) {
      if (!is_broken(cmd) && !is_missing(cmd) &&
          !model_.has_node(cmd + "_man_parsed")) {
        priority_queue_.push_back(cmd);
      }
    }
    // Also add bootstrap commands that exist
    for (const auto &cmd : k_bootstrap) {
      if (confirmed_commands_.count(cmd) && !is_broken(cmd)) {
        // Add to front so they get explored first
        priority_queue_.push_front(cmd);
      }
    }
    priority_queue_built_ = true;
    spdlog::debug("Planner: priority queue built with {} commands",
                  priority_queue_.size());
  }

  // Pop from priority queue
  while (!priority_queue_.empty()) {
    std::string cmd = priority_queue_.front();
    priority_queue_.pop_front();
    if (!is_broken(cmd) && !is_missing(cmd) &&
        !(negative_knowledge_ && negative_knowledge_->has_any_refuted(cmd))) {
      // Try --help first if not tried yet
      if (!help_tried_.count(cmd)) {
        action.command = cmd;
        action.args = {"--help"};
        mark_help_tried(cmd);
        spdlog::info("Planner: priority: trying '{} --help'", cmd);
        return action;
      }
      // If help was tried, run the command bare to see output
      if (!model_.has_node(cmd)) {
        action.command = cmd;
        spdlog::info("Planner: priority: running bare '{}'", cmd);
        return action;
      }
    }
  }

  // ---- Strategy 2: Undiscovered PATH commands with --help ----
  // Phase 5: Rate-limit undiscovered command exploration to prevent
  // getting stuck on hundreds of nonexistent commands. Only explore
  // undiscovered commands when the engine is idle (no pending experiments).
  // Only try undiscovered commands every 5th call to avoid flooding.
  static int undiscovered_counter = 0;
  undiscovered_counter++;
  if (undiscovered_counter % 5 == 0) {
    std::vector<std::string> no_help_yet;
    for (const auto &cmd : known_commands_) {
      if (broken_commands_.count(cmd) || missing_commands_.count(cmd))
        continue;
      if (confirmed_commands_.count(cmd))
        continue;
      if (curriculum_ && curriculum_->is_mastered(cmd))
        continue;
      if (!model_.has_node(cmd) && !help_tried_.count(cmd)) {
        no_help_yet.push_back(cmd);
      }
    }
    if (!no_help_yet.empty()) {
      std::srand(std::time(nullptr));
      int idx = std::rand() % no_help_yet.size();
      action.command = no_help_yet[idx];
      action.args = {"--help"};
      mark_help_tried(action.command);
      spdlog::info("Planner: trying --help on undiscovered '{}'",
                   action.command);
      return action;
    }
  }

  // ---- Strategy 3: Most uncertain edge ----
  auto [from, to, edge] = model_.most_uncertain_edge();
  if (!from.empty() && !to.empty() && from.find("_") == std::string::npos &&
      !is_broken(from) && !is_missing(from) &&
      !(negative_knowledge_ && negative_knowledge_->has_any_refuted(from)) &&
      !(curriculum_ && curriculum_->is_mastered(from))) {
    action.command = from;
    spdlog::debug("Planner: exploring uncertain '{}' (u={:.4f})", from,
                  edge.uncertainty());
    return action;
  }

  // ---- Strategy 4: Curriculum priority ----
  if (curriculum_) {
    std::string next_skill = curriculum_->next_skill_to_learn();
    if (!next_skill.empty() && !is_broken(next_skill) && !is_missing(next_skill) &&
        !(negative_knowledge_ && negative_knowledge_->has_any_refuted(next_skill))) {
      action.command = next_skill;
      action.args = {"--help"};
      spdlog::info("Planner: curriculum: trying '{} --help' (next skill to learn)",
                   next_skill);
      return action;
    }
  }

  // ---- Strategy 5: Undiscovered (fallback) ----
  std::vector<std::string> undiscovered;
  for (const auto &cmd : known_commands_) {
    if (broken_commands_.count(cmd) || missing_commands_.count(cmd) ||
        (negative_knowledge_ && negative_knowledge_->has_any_refuted(cmd)))
      continue;
    if (!model_.has_node(cmd) && !help_tried_.count(cmd)) {
      undiscovered.push_back(cmd);
    }
  }
  if (!undiscovered.empty()) {
    std::srand(std::time(nullptr));
    int idx = std::rand() % undiscovered.size();
    action.command = undiscovered[idx];
    spdlog::debug("Planner: trying undiscovered '{}'", action.command);
    return action;
  }

  // ---- Strategy 6: Least observed command ----
  std::string best_cmd;
  double min_obs = 1e9;
  for (const auto &cmd : known_commands_) {
    if (broken_commands_.count(cmd) || missing_commands_.count(cmd) ||
        (negative_knowledge_ && negative_knowledge_->has_any_refuted(cmd)) ||
        (curriculum_ && curriculum_->is_mastered(cmd)))
      continue;
    auto predictions = model_.predict(cmd);
    double total_obs = 0;
    for (const auto &[_, edge] : predictions) {
      total_obs += edge.alpha + edge.beta;
    }
    if (total_obs < min_obs) {
      min_obs = total_obs;
      best_cmd = cmd;
    }
  }

  if (!best_cmd.empty()) {
    action.command = best_cmd;
    spdlog::debug("Planner: trying least-observed '{}'", best_cmd);
    return action;
  }

  // ---- Strategy 7: Lowest-cost unexplored command ----
  std::string cheapest_cmd;
  double min_cost = 1e9;
  for (const auto &cmd : known_commands_) {
    if (broken_commands_.count(cmd) || missing_commands_.count(cmd) ||
        (negative_knowledge_ && negative_knowledge_->has_any_refuted(cmd)) ||
        (curriculum_ && curriculum_->is_mastered(cmd)))
      continue;
    if (model_.has_node(cmd))
      continue;
    double c = cost_model_.cost(cmd);
    if (c < min_cost) {
      min_cost = c;
      cheapest_cmd = cmd;
    }
  }
  if (!cheapest_cmd.empty()) {
    action.command = cheapest_cmd;
    spdlog::debug("Planner: lowest-cost unexplored '{}' (cost={:.2f})", cheapest_cmd,
                  min_cost);
    return action;
  }

  // ---- Strategy 8: Mutation discovery ----
  // Try random short strings as new commands to discover tools not on PATH
  // Uses a controlled vocabulary of common prefixes to be efficient
  if (std::rand() % 100 < 20) { // 20% chance of mutation when idle
    static const std::vector<std::string> k_mutations = {
        "b2sum",     "base32",    "base64",   "basename", "chmod",
        "chown",     "cksum",     "comm",     "csplit",   "cut",
        "dir",       "dircolors", "dirname",  "du",       "env",
        "expr",      "factor",    "fmt",      "fold",     "groups",
        "hash",      "head",      "hostid",   "id",       "join",
        "kill",      "link",      "logname",  "md5sum",   "nl",
        "nohup",     "nproc",     "numfmt",   "od",       "paste",
        "pathchk",   "pinky",     "pr",       "printenv", "printf",
        "ptx",       "realpath",  "runcon",   "seq",      "sha1sum",
        "sha224sum", "sha256sum", "shuf",     "sleep",    "sort",
        "split",     "stat",      "stdbuf",   "stty",     "sum",
        "sync",      "tac",       "tail",     "tee",      "test",
        "timeout",   "tr",        "true",     "truncate", "tsort",
        "tty",       "uname",     "unexpand", "uniq",     "unlink",
        "uptime",    "users",     "vdir",     "wc",       "who",
        "yes"};
    static size_t mutation_idx = 0;
    size_t attempts = 0;
    while (attempts < 10) {
      std::string candidate = k_mutations[mutation_idx % k_mutations.size()];
      mutation_idx++;
      attempts++;
      if (!model_.has_node(candidate) && !is_broken(candidate) &&
          !is_missing(candidate) &&
          !(negative_knowledge_ && negative_knowledge_->has_any_refuted(candidate))) {
        action.command = candidate;
        action.args = {"--help"};
        spdlog::info("Planner: mutation discovery: trying '{} --help'",
                     candidate);
        return action;
      }
    }
  }

  action.command = "ls";
  spdlog::debug("Planner: fallback to 'ls'");

  return action;
}

void Planner::mark_missing(const std::string &command) {
  missing_commands_.insert(command);
  spdlog::info("Planner: marked '{}' as MISSING (will skip permanently)",
               command);
}

bool Planner::is_missing(const std::string &command) const {
  return missing_commands_.count(command) > 0;
}

bool Planner::is_command_confirmed(const std::string &cmd) const {
  return confirmed_commands_.count(cmd) > 0;
}

void Planner::mark_command_confirmed(const std::string &cmd) {
  confirmed_commands_.insert(cmd);
  // Add to priority queue front so it gets explored soon
  if (std::find(priority_queue_.begin(), priority_queue_.end(), cmd) == priority_queue_.end())
    priority_queue_.push_front(cmd);
}

std::vector<std::string> Planner::scan_path() {
  std::vector<std::string> commands;
  const char *path_env = std::getenv("PATH");
  if (!path_env)
    return commands;

  std::string path(path_env);
  std::stringstream ss(path);
  std::string dir;

  while (std::getline(ss, dir, ':')) {
    try {
      for (const auto &entry : std::filesystem::directory_iterator(dir)) {
        if (entry.is_regular_file() || entry.is_symlink()) {
          auto perms = entry.status().permissions();
          bool executable = (perms & std::filesystem::perms::owner_exec) !=
                            std::filesystem::perms::none;
          if (executable) {
            commands.push_back(entry.path().filename().string());
          }
        }
      }
    } catch (const std::exception &) {
    }
  }

  std::sort(commands.begin(), commands.end());
  commands.erase(std::unique(commands.begin(), commands.end()), commands.end());
  return commands;
}

void Planner::mark_broken(const std::string &command) {
  broken_commands_.insert(command);
  spdlog::info("Planner: marked '{}' as broken", command);
}

bool Planner::is_broken(const std::string &command) const {
  return broken_commands_.count(command) > 0;
}

void Planner::set_known_commands(std::vector<std::string> cmds) {
  known_commands_.clear();
  for (auto &cmd : cmds) {
    known_commands_.insert(std::move(cmd));
  }
  spdlog::info("Planner: loaded {} known commands", known_commands_.size());
}

bool Planner::is_known(const std::string &cmd) const {
  return known_commands_.count(cmd) > 0;
}

size_t Planner::known_count() const { return known_commands_.size(); }

bool Planner::has_tried_help(const std::string &cmd) const {
  return help_tried_.count(cmd) > 0;
}

void Planner::mark_help_tried(const std::string &cmd) {
  help_tried_.insert(cmd);
  spdlog::debug("Planner: marked '{}' as help-tried", cmd);
}

Action Planner::suggest_chain_experiment() {
  Action action;

  std::string best_cmd;
  std::vector<std::string> verified_opts;

  for (const auto &cmd : known_commands_) {
    if (broken_commands_.count(cmd) || missing_commands_.count(cmd))
      continue;
    if (!model_.has_node(cmd))
      continue;

    auto predictions = model_.predict(cmd);
    std::vector<std::string> opts;
    for (const auto &[target, edge] : predictions) {
      if ((target.find(" --") != std::string::npos ||
           target.find(" -") != std::string::npos) &&
          edge.probability() > 0.6) {
        auto pos = target.rfind(' ');
        if (pos != std::string::npos) {
          std::string opt = target.substr(pos + 1);
          if (!opt.empty() && opt[0] == '-') {
            opts.push_back(opt);
          }
        }
      }
    }

    if (opts.size() >= 2 && opts.size() > verified_opts.size()) {
      verified_opts = opts;
      best_cmd = cmd;
    }
  }

  if (!best_cmd.empty() && verified_opts.size() >= 2) {
    action.command = best_cmd;
    action.args = {verified_opts[0], verified_opts[1]};
    spdlog::info("Planner: chaining options '{} {} {}'", best_cmd,
                 verified_opts[0], verified_opts[1]);
  }

  return action;
}

void Planner::reorder_priority_queue(
    const std::vector<std::string> &prioritized) {
  if (prioritized.empty())
    return;
  // Move prioritized commands to front of priority queue
  for (const auto &cmd : prioritized) {
    if (broken_commands_.count(cmd) || missing_commands_.count(cmd))
      continue;
    if (!is_known(cmd))
      continue;
    // Remove if already in queue, then push front
    for (auto it = priority_queue_.begin(); it != priority_queue_.end();) {
      if (*it == cmd) {
        it = priority_queue_.erase(it);
        break;
      } else
        ++it;
    }
    priority_queue_.push_front(cmd);
  }
  spdlog::debug("Planner: reordered priority queue with {} commands",
                prioritized.size());
}

double Planner::CostModel::cost(const std::string &command) const {
  auto it = expected_cost.find(command);
  if (it != expected_cost.end())
    return it->second;
  return 5.0; // default heuristic cost
}

void Planner::CostModel::observe(const std::string &command, double actual_cost) {
  double current = cost(command);
  int count = ++execution_count[command];
  expected_cost[command] =
      (current * (count - 1) + actual_cost) / static_cast<double>(count);
}

} // namespace neaigon
