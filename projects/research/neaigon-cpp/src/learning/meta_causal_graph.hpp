#pragma once

#include "types.hpp"
#include <map>
#include <memory>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// VerificationGap — tracks claims that cannot be fully verified
// within the current sandbox constraints. Each gap records what was
// attempted, why it couldn't be verified, what proxy experiment was
// used instead, and the resulting confidence from the proxy.
// -------------------------------------------------------------------
struct VerificationGap {
  std::string claim;                    // "This program requires 2000MB of RAM"
  std::string command;                  // The command that triggered the gap
  std::string sandbox_constraint;       // "memory_limit=256MB"
  std::string proxy_claim;              // "Ran with 200MB instead — succeeded"
  double proxy_confidence = 0.0;        // How confident we are in the proxy
  double extrapolated_confidence = 0.0; // Extrapolated estimate (0..1)
  std::string recorded_at;              // ISO-8601 timestamp

  json to_json() const;
  static VerificationGap from_json(const json &j);
};

// -------------------------------------------------------------------
// MetaEdge — tracks causal relationships between *process-level*
// strategies and outcomes. This is the second-order causal graph:
// it learns about the build process itself.
//
// Example: "generate_one_file_per_compile" → "fewer_build_errors"
//   alpha=12, beta=1 → 92% confidence that per-file generation
//   is better than bulk generation.
// -------------------------------------------------------------------
struct MetaEdge {
  std::string antecedent; // "splitting_long_functions"
  std::string consequent; // "reduced_linter_errors"
  std::string relation;   // "improves", "worsens", "enables", "blocks"
  double alpha = 1.0;     // Bayesian success count
  double beta = 1.0;      // Bayesian failure count
  std::vector<std::string> supporting_episodes; // build episode IDs

  double probability() const;               // alpha / (alpha + beta)
  double uncertainty() const;               // Beta variance
  void observe(bool success);               // Bayesian update
  double expected_information_gain() const; // Thompson sampling score

  json to_json() const;
  static MetaEdge from_json(const json &j);
};

// -------------------------------------------------------------------
// MetaCausalGraph — stores meta-edges (strategy → outcome) and provides
// Bayesian learning about the build process itself.
//
// Key difference from CausalModel:
//   - CausalModel learns about CLI commands and code (first-order)
//   - MetaCausalGraph learns about *how to build* (second-order)
//
// Design rationale:
//   - Uses the same Beta-distributed edges as CausalModel
//   - Stored in a separate SQLite table (meta_edges)
//   - Queried by the Planner for strategy selection
//   - Updated by the Observer after each build episode
// -------------------------------------------------------------------
class MetaCausalGraph {
public:
  MetaCausalGraph();

  // --- Meta-edge operations ---
  void observe_strategy(const std::string &antecedent,
                        const std::string &consequent, bool success,
                        const std::string &episode_id = "");

  void add_edge(const std::string &antecedent, const std::string &consequent,
                const std::string &relation = "improves");

  bool has_edge(const std::string &antecedent,
                const std::string &consequent) const;

  MetaEdge *get_edge(const std::string &antecedent,
                     const std::string &consequent);

  // Query: given an antecedent (strategy), return all consequents
  // with their probabilities and uncertainties.
  std::vector<std::pair<std::string, MetaEdge>>
  predict(const std::string &antecedent) const;

  // Find the edge with highest uncertainty — Thompson sampling target
  std::tuple<std::string, std::string, MetaEdge> most_uncertain_edge() const;

  // --- Verification gap operations ---
  void record_gap(const VerificationGap &gap);
  std::vector<VerificationGap> get_gaps() const;
  std::vector<VerificationGap>
  get_gaps_for_command(const std::string &command) const;
  size_t gap_count() const { return gaps_.size(); }

  // --- Bayesian extrapolation ---
  // Given a claim and a proxy claim with known proxy_confidence,
  // estimate the true confidence using Beta distribution extrapolation.
  // This is how the engine handles the "sandbox verification wall":
  // it explicitly marks extrapolated beliefs with lower confidence
  // and tracks why they can't be fully verified.
  double extrapolate_confidence(double proxy_confidence,
                                double extrapolation_factor = 1.5) const;

  // --- Persistence ---
  json to_json() const;
  static MetaCausalGraph from_json(const json &j);
  void save_to_db(const std::string &db_path);
  static MetaCausalGraph load_from_db(const std::string &db_path);

  // --- Utility ---
  size_t edge_count() const { return edges_.size(); }
  std::vector<std::tuple<std::string, std::string, MetaEdge>> all_edges() const;

  // --- Meta-experiment scheduling ---
  // When uncertainty is high, suggests a meta-experiment:
  // e.g., "Test whether generate_all_files or generate_one_file_per_compile
  //          leads to fewer build failures for Rust REST APIs."
  struct MetaExperiment {
    std::string antecedent_a;
    std::string antecedent_b;
    std::string consequent;
    double current_uncertainty;
    std::string description;
  };
  std::vector<MetaExperiment>
  suggest_meta_experiments(double min_uncertainty = 0.15) const;

  // Helpers for common strategy patterns
  void observe_build_strategy(const std::string &strategy_name,
                              bool build_succeeded,
                              const std::string &episode_id = "");

  // --- Built-in strategy templates ---
  static const std::vector<std::string> kDefaultStrategies;
  static const std::vector<std::string> kDefaultOutcomes;

private:
  // Meta-adjacency: antecedent -> [(consequent, edge)]
  std::map<std::string, std::vector<std::pair<std::string, MetaEdge>>> edges_;
  // Verification gaps
  std::vector<VerificationGap> gaps_;
};

} // namespace neaigon