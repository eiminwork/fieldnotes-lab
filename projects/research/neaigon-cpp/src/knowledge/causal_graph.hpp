#pragma once

#include "types.hpp"
#include <chrono>
#include <memory>
#include <shared_mutex>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// Edge status — what stage of verification an edge is in
// -------------------------------------------------------------------
enum class EdgeStatus { HYPOTHESIZED, VERIFIED, REFUTED, STALE };

std::string edge_status_string(EdgeStatus s);

// -------------------------------------------------------------------
// Provenance — where an edge's belief came from
// -------------------------------------------------------------------
enum class ProvenanceType {
  SANDBOX,           // verified by direct sandbox experiment
  LLM_HYPOTHESIS,    // proposed by LLM, not yet sandbox-verified
  USER_CORRECTION,   // explicitly provided by user correction
  PATTERN_INFERRED,  // inferred from pattern mining across commands
  DOCUMENTATION      // extracted from documentation / help text
};

std::string provenance_string(ProvenanceType p);

// -------------------------------------------------------------------
// Node types for the causal graph
// -------------------------------------------------------------------
enum class NodeType {
  COMMAND,
  FILE,
  DIRECTORY,
  PROCESS,
  CONFIG,
  DOCUMENTATION,
  INSTALLATION,
  ABSTRACT,
  UNKNOWN,
  GOAL,           // Hierarchical goal decomposition
  INTERFACE,      // Cross-file interface tracking
  PROJECT,        // Long-lived project sandbox
  API_ENDPOINT,   // REST API endpoint
  TEST,           // Test case
  VULNERABILITY,  // Security vulnerability
  SPEC_PARAMETER, // Specification parameter
  SNAPSHOT,       // Project sandbox snapshot
  CONCEPT         // Abstract concept (verb, object, domain)
};

std::string node_type_string(NodeType t);

struct CausalNode {
  std::string id;
  NodeType type = NodeType::UNKNOWN;
  std::string label;
  bool verified = false;
  bool latent = false;

  CausalNode() = default;
  CausalNode(std::string id_, NodeType type_, std::string label_ = "",
             bool verified_ = false, bool latent_ = false);
};

struct CausalEdge {
  std::string relation = "causes";
  double alpha = 1.0; // success count (Beta prior)
  double beta = 1.0;  // failure count (Beta prior)

  // --- New fields (Phase 1) ---
  EdgeStatus status = EdgeStatus::HYPOTHESIZED;
  ProvenanceType provenance = ProvenanceType::SANDBOX;
  std::string mechanism; // human-readable "why" (e.g., "-l means long format")
  std::string precondition;  // when the edge applies
  std::string postcondition; // what changes after the edge fires
  std::chrono::system_clock::time_point created_at =
      std::chrono::system_clock::now();
  std::chrono::system_clock::time_point last_observed_at =
      std::chrono::system_clock::now();

  double probability() const;
  double uncertainty() const; // variance of Beta distribution

  // Bayesian update — also promotes HYPOTHESIZED → VERIFIED on success,
  // or HYPOTHESIZED → REFUTED on repeated failure (beta >= 5).
  void observe(bool success);
  void observe(bool success, ProvenanceType prov);

  // Confidence decay — penalizes edges that haven't been re-verified recently.
  // Each half-life period that passes without observation halves alpha's
  // contribution relative to beta (moves probability toward 0.5).
  bool is_stale(double half_life_hours = 168.0) const;
  void apply_decay(double hours_passed, double half_life_hours = 168.0);

  // Promote/refute — explicit status transitions
  void promote(ProvenanceType prov = ProvenanceType::SANDBOX);
  void refute();
  void mark_stale();
};

// -------------------------------------------------------------------
// CausalModel — probabilistic directed graph using adjacency lists
// -------------------------------------------------------------------
class CausalModel {
public:
  CausalModel();
  // Copy is allowed (mutex is not copied — the new instance gets its own)
  CausalModel(const CausalModel &other);
  CausalModel &operator=(const CausalModel &other);
  // Move is allowed
  CausalModel(CausalModel &&other) noexcept;
  CausalModel &operator=(CausalModel &&other) noexcept;

  // Node operations
  void add_node(const std::string &id, NodeType type = NodeType::ABSTRACT,
                const std::string &label = "", bool verified = false,
                bool latent = false);
  bool has_node(const std::string &id) const;
  const CausalNode *get_node(const std::string &id) const;
  void ensure_node(const std::string &id, NodeType type = NodeType::ABSTRACT,
                   const std::string &label = "");

  // Edge operations
  void add_edge(const std::string &from, const std::string &to,
                const std::string &relation = "causes",
                ProvenanceType provenance = ProvenanceType::SANDBOX);
  bool has_edge(const std::string &from, const std::string &to) const;
  CausalEdge *get_edge(const std::string &from, const std::string &to);

  // Prediction — given an action, return possible outcomes with probabilities
  std::vector<std::pair<std::string, CausalEdge>>
  predict(const std::string &action_node) const;

  // Multi-step prediction: follow chained edges up to max_depth steps.
  // Returns chained outcomes with combined probabilities.
  std::vector<std::pair<std::string, CausalEdge>>
  predict_chain(const std::string &start_node, int max_depth = 3) const;

  // Bayesian update after observation
  void observe_edge(const std::string &from, const std::string &to,
                    bool success);
  void observe_and_learn(const std::string &from, const std::string &to,
                         bool success);

  // Uncertainty-based discovery
  std::tuple<std::string, std::string, CausalEdge> most_uncertain_edge() const;

  // Mark a node as verified
  void mark_verified(const std::string &id);

  // --- Persistence (Task 1.2) ---
  // Save the entire causal graph to a JSON string
  json to_json() const;
  // Load the causal graph from a JSON string
  static CausalModel from_json(const json &j);
  // Save to SQLite via the given db path (uses graph_state table)
  void save_to_db(const std::string &db_path);
  // Load from SQLite; returns empty model if no saved state
  static CausalModel load_from_db(const std::string &db_path);

  // --- Graph pruning (P7) ---
  // Remove orphaned nodes, merge duplicates, collapse high-confidence edges
  size_t prune(int max_age_episodes = -1);

  // Getters
  size_t node_count() const { return nodes_.size(); }
  size_t edge_count() const;
  std::vector<std::string> get_commands() const;
  const std::unordered_map<std::string, CausalNode> &all_nodes() const {
    return nodes_;
  }
  // Forward edges for a given node
  const std::vector<std::pair<std::string, CausalEdge>> *
  get_edges(const std::string &from) const;
  // Find all incoming edges to a node (reverse adjacency)
  std::vector<std::pair<std::string, CausalEdge>>
  incoming_edges(const std::string &to) const;
  // Get the first edge matching (from -> any) where relation=rel
  std::string find_successor(const std::string &from,
                             const std::string &relation) const;

  // Debug
  void dump() const;

private:
  // Internal adjacency: from_node_id -> [(to_node_id, edge)]
  std::unordered_map<std::string,
                     std::vector<std::pair<std::string, CausalEdge>>>
      adj_;
  // Node storage
  std::unordered_map<std::string, CausalNode> nodes_;

  // Thread safety (P6)
  mutable std::shared_mutex mutex_;
};

} // namespace neaigon