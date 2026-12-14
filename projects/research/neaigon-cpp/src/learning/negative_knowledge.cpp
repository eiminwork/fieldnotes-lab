#include "negative_knowledge.hpp"
#include <algorithm>
#include <chrono>
#include <ctime>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

NegativeKnowledge::NegativeKnowledge(CausalModel &model) : model_(model) {
  spdlog::info("NegativeKnowledge created with failure categorization");
}

void NegativeKnowledge::record(const std::string &from, const std::string &to,
                                const std::string &reason) {
  std::string key = from + "->" + to;
  if (refuted_set_.count(key))
    return; // already recorded

  RefutedEdge re;
  re.from = from;
  re.to = to;
  re.reason = reason;
  re.category = categorize_reason(reason);
  auto now = std::chrono::system_clock::now();
  auto t = std::chrono::system_clock::to_time_t(now);
  char buf[32];
  std::strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", std::gmtime(&t));
  re.refuted_at = buf;

  refuted_.push_back(re);
  refuted_set_.insert(key);

  learn_from_refutation(from, to, reason);

  // Mark edge as refuted in the causal graph
  if (model_.has_edge(from, to)) {
    auto *edge = model_.get_edge(from, to);
    if (edge && edge->status != EdgeStatus::REFUTED)
      edge->refute();
  } else {
    // Create refuted edge if it doesn't exist yet
    model_.add_edge(from, to, "causes", ProvenanceType::SANDBOX);
    auto *edge = model_.get_edge(from, to);
    if (edge)
      edge->refute();
  }

  spdlog::info("NegativeKnowledge: refuted {} -> {} [{}]", from, to,
               re.category);
}

void NegativeKnowledge::record_batch(
    const std::vector<std::tuple<std::string, std::string, std::string>>
        &refutations) {
  size_t added = 0;
  for (const auto &[from, to, reason] : refutations) {
    std::string key = from + "->" + to;
    if (refuted_set_.count(key))
      continue;
    record(from, to, reason);
    added++;
  }
  if (added > 0)
    spdlog::info("NegativeKnowledge: batch added {} new refutations", added);
}

void NegativeKnowledge::learn_from_refutation(const std::string &from,
                                               const std::string &to,
                                               const std::string &reason) {
  std::string lower = reason;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  if (lower.find("127") != std::string::npos ||
      lower.find("not found") != std::string::npos) {
    NegativeRule rule;
    rule.pattern = "exit 127";
    rule.suggestion = "sudo";
    rule.description =
        "Commands that need root or are missing exit 127 → suggest sudo";
    learned_rules_.push_back(rule);

    std::string rule_node = "negative_rule:suggest_sudo";
    if (!model_.has_node(rule_node)) {
      model_.add_node(rule_node, NodeType::CONCEPT, rule.description);
      model_.add_edge(rule_node, from, "applies_to", ProvenanceType::SANDBOX);
    }
    spdlog::info("NegativeKnowledge: learned rule '{}'", rule.description);
  }

  if (lower.find("permission denied") != std::string::npos ||
      lower.find("access denied") != std::string::npos) {
    NegativeRule rule;
    rule.pattern = "permission denied";
    rule.suggestion = "chmod / sudo";
    rule.description =
        "Commands failing with permission denied → check permissions or use sudo";
    learned_rules_.push_back(rule);

    std::string rule_node = "negative_rule:permission_denied";
    if (!model_.has_node(rule_node)) {
      model_.add_node(rule_node, NodeType::CONCEPT, rule.description);
      model_.add_edge(rule_node, from, "applies_to", ProvenanceType::SANDBOX);
    }
    spdlog::info("NegativeKnowledge: learned rule '{}'", rule.description);
  }
}

bool NegativeKnowledge::is_refuted(const std::string &from,
                                   const std::string &to) const {
  std::string key = from + "->" + to;
  return refuted_set_.count(key) > 0;
}

bool NegativeKnowledge::has_any_refuted(const std::string &command) const {
  for (const auto &re : refuted_) {
    if (re.from == command || re.to == command)
      return true;
  }
  return false;
}

std::string NegativeKnowledge::explain_refutation(const std::string &from,
                                                  const std::string &to) const {
  for (const auto &re : refuted_) {
    if (re.from == from && re.to == to) {
      std::ostringstream oss;
      oss << "The hypothesis '" << from << " -> " << to
          << "' was refuted because: " << re.reason;
      oss << " (category: " << re.category << ", refuted at: " << re.refuted_at
          << ")";
      return oss.str();
    }
  }
  return "No refutation record found for '" + from + " -> " + to + "'";
}

std::unordered_map<std::string, std::vector<RefutedEdge>>
NegativeKnowledge::by_category() const {
  std::unordered_map<std::string, std::vector<RefutedEdge>> result;
  for (const auto &re : refuted_) {
    result[re.category].push_back(re);
  }
  return result;
}

std::string NegativeKnowledge::categorize_reason(const std::string &reason) {
  std::string lower = reason;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  if (lower.find("syntax") != std::string::npos ||
      lower.find("parse error") != std::string::npos ||
      lower.find("unexpected token") != std::string::npos ||
      lower.find("invalid") != std::string::npos)
    return "syntax";

  if (lower.find("semantic") != std::string::npos ||
      lower.find("type error") != std::string::npos ||
      lower.find("undefined") != std::string::npos ||
      lower.find("cannot find") != std::string::npos ||
      lower.find("no such") != std::string::npos ||
      lower.find("not found") != std::string::npos)
    return "semantic";

  if (lower.find("timeout") != std::string::npos ||
      lower.find("timed out") != std::string::npos ||
      lower.find("too slow") != std::string::npos ||
      lower.find("deadline") != std::string::npos)
    return "timing";

  if (lower.find("permission") != std::string::npos ||
      lower.find("denied") != std::string::npos ||
      lower.find("not allowed") != std::string::npos ||
      lower.find("forbidden") != std::string::npos ||
      lower.find("access") != std::string::npos)
    return "permission";

  if (lower.find("memory") != std::string::npos ||
      lower.find("out of memory") != std::string::npos ||
      lower.find("segfault") != std::string::npos ||
      lower.find("segmentation fault") != std::string::npos ||
      lower.find("null pointer") != std::string::npos ||
      lower.find("stack overflow") != std::string::npos)
    return "memory";

  return "other";
}

NegativeKnowledge::Stats NegativeKnowledge::stats() const {
  Stats s;
  s.total_refuted = refuted_.size();
  for (const auto &re : refuted_) {
    if (re.category == "syntax")
      s.syntax_errors++;
    else if (re.category == "semantic")
      s.semantic_errors++;
    else if (re.category == "timing")
      s.timing_errors++;
    else if (re.category == "permission")
      s.permission_errors++;
    else if (re.category == "memory")
      s.memory_errors++;
    else
      s.other_errors++;
  }
  return s;
}

} // namespace neaigon