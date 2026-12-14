#pragma once

#include "knowledge/causal_graph.hpp"
#include "types.hpp"
#include <string>
#include <unordered_set>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// RefutedEdge — a pair (from->to) that was confidently refuted
// -------------------------------------------------------------------
struct RefutedEdge {
  std::string from;
  std::string to;
  std::string reason;     // error message or observation
  std::string refuted_at; // ISO-8601 timestamp
  std::string category;   // "syntax", "semantic", "timing", "permission",
                          // "memory", "other"
};

// -------------------------------------------------------------------
// NegativeRule — a reusable rule extracted from refutations
// -------------------------------------------------------------------
struct NegativeRule {
  std::string pattern;      // e.g., "exit 127"
  std::string suggestion;   // e.g., "sudo"
  std::string description;  // human-readable rule
};

// -------------------------------------------------------------------
// NegativeKnowledge — Phase 2: stores refuted edge references so
// the system remembers what DOESN'T work (not just what does).
//
// Enhanced from v7.0:
//  - Categorizes failures (syntax/semantic/timing/permission/memory/other)
//  - Generates refutation "why" explanations for TraceVerbalizer
//  - Integrates with planner to avoid known-broken paths
//  - Batch recording with deduplication
//  - Pattern extraction from groups of related refutations
// -------------------------------------------------------------------
class NegativeKnowledge {
public:
  NegativeKnowledge(CausalModel &model);

  // Record a single refuted hypothesis
  void record(const std::string &from, const std::string &to,
              const std::string &reason);

  // Batch record multiple refutations (with dedup)
  void record_batch(
      const std::vector<std::tuple<std::string, std::string, std::string>>
          &refutations);

  // Extract reusable rules from refutations (e.g., exit 127 → suggest sudo)
  void learn_from_refutation(const std::string &from, const std::string &to,
                             const std::string &reason);

  // Check if a hypothesis has been refuted
  bool is_refuted(const std::string &from, const std::string &to) const;

  // Check if a command has ANY refuted edge (useful for planner avoidance)
  bool has_any_refuted(const std::string &command) const;

  // Get a human-readable "why not" explanation for a refuted edge
  std::string explain_refutation(const std::string &from,
                                 const std::string &to) const;

  // Get all refuted edges
  const std::vector<RefutedEdge> &all_refuted() const { return refuted_; }

  // Get learned negative rules
  const std::vector<NegativeRule> &learned_rules() const { return learned_rules_; }

  // Get refuted count
  size_t count() const { return refuted_.size(); }

  // Get refuted edges grouped by category
  std::unordered_map<std::string, std::vector<RefutedEdge>> by_category() const;

  // Auto-categorize a reason string into a category
  static std::string categorize_reason(const std::string &reason);

  struct Stats {
    size_t total_refuted = 0;
    size_t syntax_errors = 0;
    size_t semantic_errors = 0;
    size_t timing_errors = 0;
    size_t permission_errors = 0;
    size_t memory_errors = 0;
    size_t other_errors = 0;
  };
  Stats stats() const;

private:
  CausalModel &model_;
  std::vector<RefutedEdge> refuted_;
  std::vector<NegativeRule> learned_rules_;
  // Fast lookup: "from->to" key
  std::unordered_set<std::string> refuted_set_;
};

} // namespace neaigon