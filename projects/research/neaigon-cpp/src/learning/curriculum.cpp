#include "learning/curriculum.hpp"
#include <algorithm>
#include <chrono>
#include <cmath>
#include <numeric>
#include <set>
#include <spdlog/spdlog.h>

namespace neaigon {

Curriculum::Curriculum(CausalModel &model) : model_(model) {}

void Curriculum::init_default_curriculum() {
  skills_.clear();
  skill_index_.clear();

  auto add = [&](const std::string &id, int diff,
                 std::vector<std::string> prereqs) {
    SkillNode skill;
    skill.id = id;
    skill.difficulty = diff;
    skill.prerequisites = std::move(prereqs);
    skill.locked = !skill.prerequisites.empty();
    skill_index_[id] = skills_.size();
    skills_.push_back(std::move(skill));
  };

  add("cat", 1, {});
  add("ls", 1, {});
  add("pwd", 1, {});
  add("echo", 1, {});
  add("whoami", 1, {});
  add("date", 1, {});
  add("python3", 1, {});
  add("sort", 2, {"cat"});
  add("grep", 2, {"cat"});
  add("wc", 2, {"cat"});
  add("head", 2, {"cat"});
  add("tail", 2, {"cat"});
  add("mkdir", 2, {"ls"});
  add("touch", 2, {"ls"});
  add("find", 3, {"ls", "cat"});
  add("diff", 3, {"cat", "sort"});
  add("cut", 3, {"cat"});
  add("uniq", 3, {"sort"});
  add("tee", 3, {"cat"});
  add("tr", 3, {"cat"});
  add("stat", 3, {"ls"});
  add("sed", 4, {"grep", "sort"});
  add("xargs", 4, {"find"});
  add("chmod", 4, {"ls", "stat"});
  add("awk", 5, {"sed", "grep"});
  add("jq", 5, {"cat"});
  add("py:len", 1, {"python3"});
  add("py:sorted", 1, {"python3"});
  add("py:print", 1, {"python3"});
  add("py:range", 1, {"python3"});
  add("py:type", 1, {"python3"});
  add("py:str.split", 2, {"python3"});
  add("py:str.strip", 2, {"python3"});
  add("py:str.replace", 2, {"python3"});
  add("py:str.join", 2, {"python3"});
  add("py:dict.get", 2, {"python3"});
  add("py:map", 3, {"python3"});
  add("py:filter", 3, {"python3"});
  add("py:open", 3, {"python3"});
  add("cpp:std::cout", 1, {"g++"});
  add("cpp:std::string::size", 1, {"g++"});
  add("cpp:std::vector::push_back", 2, {"g++"});
  add("cpp:std::vector::pop_back", 2, {"g++"});
  add("cpp:std::sort", 3, {"g++", "cpp:std::vector::push_back"});
  add("cpp:std::find", 3, {"g++", "cpp:std::vector::push_back"});
  add("cpp:std::accumulate", 3, {"g++"});
  add("rs:Vec::push", 1, {"cargo"});
  add("rs:Vec::pop", 1, {"cargo"});
  add("rs:String::from", 1, {"cargo"});
  add("rs:format!", 2, {"cargo", "rs:String::from"});
  add("rs:HashMap::insert", 2, {"cargo"});
  add("js:console.log", 1, {"node"});
  add("js:Array.map", 1, {"node"});
  add("js:Array.filter", 1, {"node"});
  add("js:Array.reduce", 2, {"node"});
  add("js:JSON.parse", 2, {"node"});
  add("js:JSON.stringify", 2, {"node"});

  spdlog::info("Curriculum: initialized with {} skills", skills_.size());
  refresh_from_graph();
  refresh_lock_status();
}

void Curriculum::discover_from_graph() {
  // Auto-populate skills from commands in the causal graph not yet tracked
  for (const auto &cmd : model_.get_commands()) {
    if (skill_index_.count(cmd))
      continue;
    // Only add if it has edges (some learning has happened)
    auto *edges = model_.get_edges(cmd);
    if (!edges || edges->empty())
      continue;

    SkillNode skill;
    skill.id = cmd;
    skill.difficulty = 3; // default medium for auto-discovered
    skill.prerequisites = {};
    skill.locked = false;
    skill_index_[cmd] = skills_.size();
    skills_.push_back(std::move(skill));
  }
  if (!skills_.empty())
    refresh_lock_status();
}

void Curriculum::add_skill(const SkillNode &skill) {
  skill_index_[skill.id] = skills_.size();
  skills_.push_back(skill);
  refresh_lock_status();
}

double Curriculum::compute_exploration_value(const SkillNode &skill) const {
  auto predictions = model_.predict(skill.id);
  double uncertainty = 0.5;
  for (const auto &[_, edge] : predictions) {
    uncertainty = std::max(uncertainty, edge.uncertainty());
  }
  // Bonus for higher difficulty: difficulty 5 gets 1.5x, difficulty 10 gets 2x
  double diff_bonus = 1.0 + static_cast<double>(skill.difficulty) / 10.0;
  return uncertainty * diff_bonus;
}

std::vector<std::string>
Curriculum::suggest_exploration_targets(size_t max_count) {
  refresh_from_graph();
  refresh_lock_status();

  std::vector<std::pair<double, std::string>> candidates;
  for (auto &skill : skills_) {
    if (skill.locked || skill.mastered)
      continue;
    skill.exploration_value = compute_exploration_value(skill);
    candidates.push_back({skill.exploration_value, skill.id});
  }
  if (candidates.empty())
    return {};

  std::sort(candidates.begin(), candidates.end(),
            [](const auto &a, const auto &b) { return a.first > b.first; });

  std::vector<std::string> result;
  for (size_t i = 0; i < std::min(max_count, candidates.size()); ++i) {
    result.push_back(candidates[i].second);
  }

  spdlog::info("Curriculum: suggested {} exploration targets", result.size());
  return result;
}

std::vector<std::string> Curriculum::prioritize_unmastered() {
  return suggest_exploration_targets(skills_.size());
}

std::string Curriculum::next_skill_to_learn() {
  auto targets = suggest_exploration_targets(1);
  if (!targets.empty())
    return targets[0];
  return "";
}

std::vector<Curriculum::SkillNode> Curriculum::unlocked_skills() const {
  std::vector<SkillNode> result;
  for (const auto &skill : skills_) {
    if (!skill.locked && !skill.mastered) {
      result.push_back(skill);
    }
  }
  return result;
}

bool Curriculum::is_mastered(const std::string &skill_id) const {
  return mastered_skills_.count(skill_id) > 0;
}

void Curriculum::mark_mastered(const std::string &skill_id) {
  mastered_skills_.insert(skill_id);
  mastery_timestamps_.push_back(std::chrono::system_clock::now());
  spdlog::info("Curriculum: skill '{}' marked as mastered", skill_id);
  auto it = skill_index_.find(skill_id);
  if (it != skill_index_.end()) {
    skills_[it->second].mastered = true;
  }
  refresh_lock_status();
}

double Curriculum::learning_velocity() const {
  if (mastery_timestamps_.size() < 2)
    return 0.0;
  auto now = std::chrono::system_clock::now();
  auto first = mastery_timestamps_.front();
  auto duration = std::chrono::duration_cast<std::chrono::hours>(now - first);
  double hours = duration.count();
  if (hours < 0.01)
    hours = 0.01;
  return static_cast<double>(mastered_skills_.size()) / hours;
}

int Curriculum::current_difficulty_level() const {
  int mastered_count = mastered_skills_.size();
  if (mastered_count < 10)
    return 1;
  if (mastered_count < 25)
    return 2;
  if (mastered_count < 40)
    return 3;
  if (mastered_count < 60)
    return 4;
  return 5;
}

void Curriculum::refresh_from_graph() {
  mastered_skills_.clear();
  for (auto &skill : skills_) {
    auto predictions = model_.predict(skill.id);
    double total_alpha = std::accumulate(
        predictions.begin(), predictions.end(), 0.0,
        [](double sum, const auto &p) { return sum + p.second.alpha; });
    if (total_alpha >= 10.0 || model_.has_node(skill.id + "_verified")) {
      mastered_skills_.insert(skill.id);
      skill.mastered = true;
    } else {
      skill.mastered = false;
    }
    skill.exploration_value = compute_exploration_value(skill);
  }
}

void Curriculum::refresh_lock_status() {
  for (auto &skill : skills_) {
    if (skill.mastered) {
      skill.locked = false;
      continue;
    }
    if (skill.prerequisites.empty()) {
      skill.locked = false;
      continue;
    }
    bool all_met = true;
    for (const auto &prereq : skill.prerequisites) {
      if (mastered_skills_.count(prereq) == 0) {
        all_met = false;
        break;
      }
    }
    skill.locked = !all_met;
  }
}

Curriculum::CurriculumStats Curriculum::get_stats() const {
  CurriculumStats stats;
  stats.total_skills = skills_.size();
  stats.mastered_skills = mastered_skills_.size();
  stats.available_skills = 0;
  double total_value = 0.0;
  for (const auto &skill : skills_) {
    if (!skill.locked && !skill.mastered) {
      stats.available_skills++;
      total_value += skill.exploration_value;
    }
  }
  stats.current_level = current_difficulty_level();
  if (stats.available_skills > 0)
    stats.avg_exploration_value = total_value / stats.available_skills;
  return stats;
}

} // namespace neaigon