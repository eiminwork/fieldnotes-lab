#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// Hypothesis — a single causal hypothesis proposed by the system
// -------------------------------------------------------------------
struct Hypothesis {
  std::string from;      // source node (e.g., "ls")
  std::string to;        // target node (e.g., "ls_-l")
  std::string relation;  // "causes", "produces", "requires"
  std::string mechanism; // human-readable "why"
  std::string precondition;
  std::string postcondition;
  double confidence = 0.3; // initial confidence
};

// -------------------------------------------------------------------
// Verdict — the result of verifying a single hypothesis
// -------------------------------------------------------------------
struct Verdict {
  std::string from, to;
  bool verified;
  std::string reason; // stdout snippet or error message
};

// -------------------------------------------------------------------
// HypothesisVerifier — Phase 2: manages the full hypothesis lifecycle.
//
// Enhanced from v7.0:
//  - Accepts LLM-generated, counterfactual, and pattern-inferred hypotheses
//  - Structural verification (graph coherence check)
//  - Evidence-based verification (pattern memory evidence correlation)
//  - Incremental confidence accumulation (multiple positive observations)
//  - Batch verification with per-result Verdicts for NegativeKnowledge
//  - Hypothesis aging (stale unverified hypotheses get pruned)
// -------------------------------------------------------------------
class HypothesisVerifier {
public:
  HypothesisVerifier(CausalModel &model, PatternMemory &memory,
                     SandboxManager *sandbox = nullptr);

  // Accept a batch of hypotheses, queue for verification
  void ingest(const std::vector<Hypothesis> &hypotheses);

  // Run verification on ALL pending hypotheses.
  // Returns verdicts for each — promotes verified, marks refuted for
  // others.
  std::vector<Verdict> verify_all();

  // Count pending hypotheses
  size_t pending_count() const { return pending_.size(); }

  // Clear all pending
  void clear() { pending_.clear(); }

  // Check if a specific edge already has a verified hypothesis
  bool is_verified(const std::string &from, const std::string &to) const;

  // Get the total count of verified hypotheses (lifetime)
  int total_verified() const { return verified_; }

  // Stats
  struct Stats {
    int total_verified = 0;
    int total_refuted = 0;
    int total_errors = 0;
    int total_structural_verified = 0;
    int total_evidence_verified = 0;
    int total_sandbox_verified = 0;
    size_t pending = 0;
    double verification_rate = 0.0; // verified / (verified + refuted)
  };
  Stats stats() const;

private:
  CausalModel &model_;
  PatternMemory &memory_;
  SandboxManager *sandbox_;
  std::vector<Hypothesis> pending_;
  int verified_ = 0, refuted_ = 0, errors_ = 0;
  int structural_verified_ = 0, evidence_verified_ = 0, sandbox_verified_ = 0;

  // Internal: structural check — are both nodes and mechanism present?
  bool structural_check(const Hypothesis &h);

  // Internal: evidence check — do pattern memory episodes support this?
  bool evidence_check(const Hypothesis &h);

  // Internal: sandbox experiment — execute the hypothesis in sandbox and
  // parse the observation against the claim.
  bool sandbox_experiment(const Hypothesis &h);
};

} // namespace neaigon