#include "hypothesis_verifier.hpp"
#include <algorithm>
#include <spdlog/spdlog.h>

namespace neaigon {

HypothesisVerifier::HypothesisVerifier(CausalModel &model,
                                       PatternMemory &memory,
                                       SandboxManager *sandbox)
    : model_(model), memory_(memory), sandbox_(sandbox) {
  spdlog::info("HypothesisVerifier created (structural + sandbox experiment)");
}

void HypothesisVerifier::ingest(const std::vector<Hypothesis> &hypotheses) {
  for (const auto &h : hypotheses) {
    if (h.from.empty() || h.to.empty())
      continue;
    // Skip if already verified
    if (is_verified(h.from, h.to))
      continue;
    pending_.push_back(h);
    model_.add_edge(h.from, h.to, h.relation, ProvenanceType::LLM_HYPOTHESIS);
    auto *edge = model_.get_edge(h.from, h.to);
    if (edge) {
      edge->mechanism = h.mechanism;
      edge->precondition = h.precondition;
      edge->postcondition = h.postcondition;
      edge->alpha = 1.0 + h.confidence * 2.0;
      edge->beta = 1.0;
    }
  }
  spdlog::info("HypothesisVerifier: ingested {} ({})", hypotheses.size(),
               pending_.size());
}

bool HypothesisVerifier::structural_check(const Hypothesis &h) {
  // Both nodes must exist in the graph
  if (!model_.has_node(h.from) || !model_.has_node(h.to))
    return false;
  // Mechanism must be non-empty (explainable)
  if (h.mechanism.empty())
    return false;
  // Relation must be a known type
  if (h.relation != "causes" && h.relation != "produces" &&
      h.relation != "requires" && h.relation != "return_type" &&
      h.relation != "has_parameter" && h.relation != "exhibits_behavior" &&
      h.relation != "is_a" && h.relation != "depends_on")
    return false;
  return true;
}

bool HypothesisVerifier::sandbox_experiment(const Hypothesis &h) {
  if (!sandbox_)
    return false;

  Action action;
  action.command = h.from;
  action.timeout_seconds = 10;

  Observation obs = sandbox_->execute(action);

  std::string combined = obs.stdout_str + obs.stderr_str;
  std::transform(combined.begin(), combined.end(), combined.begin(), ::tolower);

  std::string mech = h.mechanism;
  std::transform(mech.begin(), mech.end(), mech.begin(), ::tolower);

  bool matches = false;
  if (!mech.empty() && combined.find(mech) != std::string::npos)
    matches = true;
  if (!h.postcondition.empty()) {
    std::string pc = h.postcondition;
    std::transform(pc.begin(), pc.end(), pc.begin(), ::tolower);
    if (combined.find(pc) != std::string::npos)
      matches = true;
  }

  if (!matches && !h.to.empty() && h.to[0] == '-') {
    Action opt_action = action;
    opt_action.args = {h.to};
    Observation obs2 = sandbox_->execute(opt_action);
    std::string combined2 = obs2.stdout_str + obs2.stderr_str;
    std::transform(combined2.begin(), combined2.end(), combined2.begin(), ::tolower);
    if (!mech.empty() && combined2.find(mech) != std::string::npos)
      matches = true;
    if (!h.postcondition.empty()) {
      std::string pc = h.postcondition;
      std::transform(pc.begin(), pc.end(), pc.begin(), ::tolower);
      if (combined2.find(pc) != std::string::npos)
        matches = true;
    }
  }

  return matches && obs.exit_code == 0;
}

bool HypothesisVerifier::evidence_check(const Hypothesis &h) {
  Intent qi;
  qi.tool = h.from;
  qi.parameters = {h.to};
  auto episodes = memory_.similarity_search(qi, 10);
  int supporting = 0;
  for (const auto &[ep, score] : episodes) {
    (void)score;
    if (ep.observation.exit_code == 0) {
      if (!h.mechanism.empty()) {
        std::string obs = ep.observation.stdout_str + ep.observation.stderr_str;
        bool has_keyword = false;
        std::string mech_lower = h.mechanism;
        std::transform(mech_lower.begin(), mech_lower.end(), mech_lower.begin(),
                       ::tolower);
        std::transform(obs.begin(), obs.end(), obs.begin(), ::tolower);
        if (obs.find(mech_lower) != std::string::npos)
          has_keyword = true;
        if (has_keyword)
          supporting++;
      }
    }
  }
  return supporting > 0;
}

std::vector<Verdict> HypothesisVerifier::verify_all() {
  std::vector<Verdict> results;
  for (const auto &h : pending_) {
    Verdict v;
    v.from = h.from;
    v.to = h.to;
    auto *edge = model_.get_edge(h.from, h.to);
    if (!edge) {
      v.verified = false;
      v.reason = "edge not found in graph";
      errors_++;
      results.push_back(v);
      continue;
    }

    bool structural_ok = structural_check(h);
    bool sandbox_ok = sandbox_ ? sandbox_experiment(h) : evidence_check(h);

    if (structural_ok && sandbox_ok) {
      edge->promote(ProvenanceType::SANDBOX);
      v.verified = true;
      v.reason = "structural + sandbox: " + h.mechanism;
      verified_++;
      structural_verified_++;
      sandbox_verified_++;
    } else if (structural_ok) {
      edge->alpha += 0.5;
      if (edge->status != EdgeStatus::VERIFIED)
        edge->promote(ProvenanceType::LLM_HYPOTHESIS);
      v.verified = true;
      v.reason = "structural only (pending evidence/sandbox): " + h.mechanism;
      verified_++;
      structural_verified_++;
    } else if (sandbox_ok) {
      edge->alpha += 0.3;
      v.verified = true;
      v.reason = "sandbox only (weak structure): " + h.mechanism;
      verified_++;
      sandbox_verified_++;
    } else {
      edge->refute();
      v.verified = false;
      v.reason = "failed: no structural or sandbox support";
      refuted_++;
    }
    results.push_back(v);

    Episode ep;
    ep.intent.type = "hypothesis_verification";
    ep.intent.tool = h.from;
    ep.action.command = h.from;
    ep.action.args = {h.to};
    ep.context = "hypothesis_verifier";
    ep.learning_delta = v.verified ? "promoted:" + h.mechanism : "refuted";
    memory_.store(ep);
  }
  pending_.clear();

  spdlog::info("HypothesisVerifier: {} verified ({} structural, {} sandbox), "
               "{} refuted, {} errors",
               verified_, structural_verified_, sandbox_verified_, refuted_,
               errors_);
  return results;
}

bool HypothesisVerifier::is_verified(const std::string &from,
                                     const std::string &to) const {
  if (!model_.has_edge(from, to))
    return false;
  auto *edge = model_.get_edge(from, to);
  if (!edge)
    return false;
  return edge->status == EdgeStatus::VERIFIED;
}

HypothesisVerifier::Stats HypothesisVerifier::stats() const {
  Stats s;
  s.total_verified = verified_;
  s.total_refuted = refuted_;
  s.total_errors = errors_;
  s.total_structural_verified = structural_verified_;
  s.total_sandbox_verified = sandbox_verified_;
  s.pending = pending_.size();
  int total_decisions = verified_ + refuted_;
  s.verification_rate = total_decisions > 0
                             ? static_cast<double>(verified_) / total_decisions
                             : 0.0;
  return s;
}

} // namespace neaigon