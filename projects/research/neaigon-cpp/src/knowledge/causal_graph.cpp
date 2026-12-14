#include "causal_graph.hpp"
#include <algorithm>
#include <cmath>
#include <spdlog/spdlog.h>
#include <sqlite3.h>
#include <unordered_set>

namespace neaigon {

// -------------------------------------------------------------------
// Edge status & provenance string helpers
// -------------------------------------------------------------------
std::string edge_status_string(EdgeStatus s) {
  switch (s) {
  case EdgeStatus::HYPOTHESIZED:
    return "hypothesized";
  case EdgeStatus::VERIFIED:
    return "verified";
  case EdgeStatus::REFUTED:
    return "refuted";
  case EdgeStatus::STALE:
    return "stale";
  }
  return "unknown";
}

std::string provenance_string(ProvenanceType p) {
  switch (p) {
  case ProvenanceType::SANDBOX:
    return "sandbox";
  case ProvenanceType::LLM_HYPOTHESIS:
    return "llm_hypothesis";
  case ProvenanceType::USER_CORRECTION:
    return "user_correction";
  case ProvenanceType::PATTERN_INFERRED:
    return "pattern_inferred";
  case ProvenanceType::DOCUMENTATION:
    return "documentation";
  }
  return "unknown";
}

std::string node_type_string(NodeType t) {
  switch (t) {
  case NodeType::COMMAND:
    return "command";
  case NodeType::FILE:
    return "file";
  case NodeType::DIRECTORY:
    return "directory";
  case NodeType::PROCESS:
    return "process";
  case NodeType::CONFIG:
    return "config";
  case NodeType::DOCUMENTATION:
    return "documentation";
  case NodeType::INSTALLATION:
    return "installation";
  case NodeType::ABSTRACT:
    return "abstract";
  case NodeType::UNKNOWN:
    return "unknown";
  case NodeType::GOAL:
    return "goal";
  case NodeType::INTERFACE:
    return "interface";
  case NodeType::PROJECT:
    return "project";
  case NodeType::API_ENDPOINT:
    return "api_endpoint";
  case NodeType::TEST:
    return "test";
  case NodeType::VULNERABILITY:
    return "vulnerability";
  case NodeType::SPEC_PARAMETER:
    return "spec_parameter";
  case NodeType::SNAPSHOT:
    return "snapshot";
  case NodeType::CONCEPT:
    return "concept";
  }
  return "unknown";
}

CausalNode::CausalNode(std::string id_, NodeType type_, std::string label_,
                       bool verified_, bool latent_)
    : id(std::move(id_)), type(type_), label(std::move(label_)),
      verified(verified_), latent(latent_) {}

double CausalEdge::probability() const { return alpha / (alpha + beta); }

double CausalEdge::uncertainty() const {
  double s = alpha + beta;
  return (alpha * beta) / (s * s * (s + 1.0));
}

void CausalEdge::observe(bool success) {
  observe(success, ProvenanceType::SANDBOX);
}

void CausalEdge::observe(bool success, ProvenanceType prov) {
  if (success)
    alpha += 1.0;
  else
    beta += 1.0;

  last_observed_at = std::chrono::system_clock::now();

  // Status transitions
  if (success && status == EdgeStatus::HYPOTHESIZED) {
    status = EdgeStatus::VERIFIED;
    provenance = prov;
    spdlog::info("CausalEdge: promoted to VERIFIED (provenance={})",
                 provenance_string(prov));
  } else if (!success && beta >= 5.0 && status == EdgeStatus::HYPOTHESIZED) {
    status = EdgeStatus::REFUTED;
    spdlog::info("CausalEdge: refuted after {} failures",
                 static_cast<int>(beta));
  }
}

void CausalEdge::promote(ProvenanceType prov) {
  status = EdgeStatus::VERIFIED;
  provenance = prov;
  last_observed_at = std::chrono::system_clock::now();
}

void CausalEdge::refute() {
  status = EdgeStatus::REFUTED;
  last_observed_at = std::chrono::system_clock::now();
}

void CausalEdge::mark_stale() {
  status = EdgeStatus::STALE;
  last_observed_at = std::chrono::system_clock::now();
}

bool CausalEdge::is_stale(double half_life_hours) const {
  auto now = std::chrono::system_clock::now();
  auto elapsed =
      std::chrono::duration_cast<std::chrono::hours>(now - last_observed_at)
          .count();
  return elapsed > half_life_hours;
}

void CausalEdge::apply_decay(double hours_passed, double half_life_hours) {
  if (half_life_hours <= 0.0 || hours_passed <= 0.0)
    return;

  // For each half-life period that passes, move alpha toward 1.0
  // (prior) and beta toward 1.0 by averaging with a decay factor.
  // This pulls probability toward 0.5 over time without new observations.
  double periods = hours_passed / half_life_hours;
  double decay_factor = std::pow(0.5, periods); // 0.5 after 1 half-life

  alpha = 1.0 + (alpha - 1.0) * decay_factor;
  beta = 1.0 + (beta - 1.0) * decay_factor;

  if (alpha < 1.0)
    alpha = 1.0;
  if (beta < 1.0)
    beta = 1.0;

  if (is_stale(half_life_hours) && status == EdgeStatus::VERIFIED) {
    mark_stale();
    spdlog::debug("CausalEdge: stale after {} hours (p={:.3f})", hours_passed,
                  probability());
  }
}

// -------------------------------------------------------------------
// CausalModel
// -------------------------------------------------------------------
CausalModel::CausalModel() { spdlog::info("CausalModel created"); }

// Copy constructor — mutex is not copied, new instance gets its own
CausalModel::CausalModel(const CausalModel &other) {
  std::shared_lock lock(other.mutex_);
  adj_ = other.adj_;
  nodes_ = other.nodes_;
}

CausalModel &CausalModel::operator=(const CausalModel &other) {
  if (this != &other) {
    std::unique_lock my_lock(mutex_, std::defer_lock);
    std::shared_lock other_lock(other.mutex_, std::defer_lock);
    std::lock(my_lock, other_lock);
    adj_ = other.adj_;
    nodes_ = other.nodes_;
  }
  return *this;
}

// Move constructor
CausalModel::CausalModel(CausalModel &&other) noexcept {
  std::unique_lock lock(other.mutex_);
  adj_ = std::move(other.adj_);
  nodes_ = std::move(other.nodes_);
}

CausalModel &CausalModel::operator=(CausalModel &&other) noexcept {
  if (this != &other) {
    std::unique_lock my_lock(mutex_, std::defer_lock);
    std::unique_lock other_lock(other.mutex_, std::defer_lock);
    std::lock(my_lock, other_lock);
    adj_ = std::move(other.adj_);
    nodes_ = std::move(other.nodes_);
  }
  return *this;
}

void CausalModel::add_node(const std::string &id, NodeType type,
                           const std::string &label, bool verified,
                           bool latent) {
  std::unique_lock lock(mutex_);
  if (nodes_.count(id)) {
    spdlog::debug("CausalModel: node '{}' already exists", id);
    return;
  }
  nodes_[id] = CausalNode(id, type, label, verified, latent);
  spdlog::debug("CausalModel: added node '{}' (type={})", id,
                node_type_string(type));
}

bool CausalModel::has_node(const std::string &id) const {
  std::shared_lock lock(mutex_);
  return nodes_.count(id) > 0;
}

const CausalNode *CausalModel::get_node(const std::string &id) const {
  std::shared_lock lock(mutex_);
  auto it = nodes_.find(id);
  if (it != nodes_.end())
    return &it->second;
  return nullptr;
}

void CausalModel::ensure_node(const std::string &id, NodeType type,
                              const std::string &label) {
  std::unique_lock lock(mutex_);
  if (nodes_.count(id) == 0) {
    nodes_[id] = CausalNode(id, type, label, false, false);
    spdlog::debug("CausalModel: added node '{}' (type={})", id,
                  node_type_string(type));
  }
}

void CausalModel::add_edge(const std::string &from, const std::string &to,
                           const std::string &relation,
                           ProvenanceType provenance) {
  std::unique_lock lock(mutex_);
  // Auto-add nodes if they don't exist
  if (nodes_.count(from) == 0)
    nodes_[from] = CausalNode(from, NodeType::ABSTRACT);
  if (nodes_.count(to) == 0)
    nodes_[to] = CausalNode(to, NodeType::ABSTRACT);

  auto &edges = adj_[from];
  for (auto &[target, edge] : edges) {
    if (target == to) {
      spdlog::debug("CausalModel: edge '{}'->'{}' already exists", from, to);
      return;
    }
  }
  CausalEdge new_edge;
  new_edge.relation = relation;
  new_edge.provenance = provenance;
  if (provenance == ProvenanceType::LLM_HYPOTHESIS)
    new_edge.status = EdgeStatus::HYPOTHESIZED;
  else if (provenance == ProvenanceType::USER_CORRECTION)
    new_edge.status = EdgeStatus::VERIFIED; // user corrections are trusted
  else if (provenance == ProvenanceType::PATTERN_INFERRED)
    new_edge.status =
        EdgeStatus::HYPOTHESIZED; // inferred patterns need sandbox verification
  else
    new_edge.status =
        EdgeStatus::VERIFIED; // sandbox-created edges start verified
  edges.emplace_back(to, std::move(new_edge));
  spdlog::debug("CausalModel: added edge '{}' -> '{}' ({}) [{}]", from, to,
                relation, provenance_string(provenance));
}

bool CausalModel::has_edge(const std::string &from,
                           const std::string &to) const {
  std::shared_lock lock(mutex_);
  auto it = adj_.find(from);
  if (it == adj_.end())
    return false;
  for (const auto &[target, _] : it->second) {
    if (target == to)
      return true;
  }
  return false;
}

CausalEdge *CausalModel::get_edge(const std::string &from,
                                  const std::string &to) {
  std::shared_lock lock(mutex_);
  auto it = adj_.find(from);
  if (it == adj_.end())
    return nullptr;
  for (auto &[target, edge] : it->second) {
    if (target == to)
      return &edge;
  }
  return nullptr;
}

std::vector<std::pair<std::string, CausalEdge>>
CausalModel::predict(const std::string &action_node) const {
  std::shared_lock lock(mutex_);
  std::vector<std::pair<std::string, CausalEdge>> results;
  auto it = adj_.find(action_node);
  if (it == adj_.end())
    return results;
  for (const auto &[target, edge] : it->second) {
    results.emplace_back(target, edge);
  }
  return results;
}

void CausalModel::observe_edge(const std::string &from, const std::string &to,
                               bool success) {
  std::unique_lock lock(mutex_);
  auto it = adj_.find(from);
  if (it == adj_.end())
    return;
  for (auto &[target, edge] : it->second) {
    if (target == to) {
      edge.observe(success);
      spdlog::debug("CausalModel: edge '{}'->'{}' updated: p={:.3f}", from, to,
                    edge.probability());
      return;
    }
  }
}

void CausalModel::observe_and_learn(const std::string &from,
                                    const std::string &to, bool success) {
  observe_edge(from, to, success);
}

std::tuple<std::string, std::string, CausalEdge>
CausalModel::most_uncertain_edge() const {
  std::shared_lock lock(mutex_);
  std::string best_from, best_to;
  CausalEdge best_edge;
  double best_u = -1.0;

  for (const auto &[from, edges] : adj_) {
    for (const auto &[to, edge] : edges) {
      if (edge.uncertainty() > best_u) {
        best_u = edge.uncertainty();
        best_from = from;
        best_to = to;
        best_edge = edge;
      }
    }
  }
  return {best_from, best_to, best_edge};
}

void CausalModel::mark_verified(const std::string &id) {
  std::unique_lock lock(mutex_);
  auto it = nodes_.find(id);
  if (it != nodes_.end()) {
    it->second.verified = true;
    spdlog::debug("CausalModel: node '{}' marked verified", id);
  }
}

size_t CausalModel::edge_count() const {
  std::shared_lock lock(mutex_);
  size_t total = 0;
  for (const auto &[_, edges] : adj_) {
    total += edges.size();
  }
  return total;
}

std::vector<std::string> CausalModel::get_commands() const {
  std::shared_lock lock(mutex_);
  std::vector<std::string> cmds;
  for (const auto &[id, node] : nodes_) {
    if (node.type == NodeType::COMMAND) {
      cmds.push_back(id);
    }
  }
  return cmds;
}

// -------------------------------------------------------------------
// Persistence (Task 1.2)
// -------------------------------------------------------------------

size_t CausalModel::prune(int max_age_episodes) {
  std::unique_lock lock(mutex_);

  size_t removed = 0;

  // 1. Remove orphaned nodes (nodes with zero edges, not COMMAND type)
  //    Commands are always kept even if they have no edges yet
  std::unordered_set<std::string> nodes_with_edges;
  for (const auto &[from, edges] : adj_) {
    nodes_with_edges.insert(from);
    for (const auto &[to, _] : edges) {
      nodes_with_edges.insert(to);
    }
  }

  std::vector<std::string> to_remove;
  for (const auto &[id, node] : nodes_) {
    if (node.type != NodeType::COMMAND &&
        nodes_with_edges.find(id) == nodes_with_edges.end()) {
      // This node has no edges and is not a COMMAND — orphaned
      to_remove.push_back(id);
    }
  }
  for (const auto &id : to_remove) {
    nodes_.erase(id);
    removed++;
  }

  if (removed > 0) {
    spdlog::info("CausalModel: prune removed {} orphaned nodes", removed);
  }

  // 2. Merge duplicate nodes with identical labels and types
  //    Group nodes by (type, label) and merge into first occurrence
  std::unordered_map<std::string, std::vector<std::string>> label_groups;
  for (const auto &[id, node] : nodes_) {
    if (node.type != NodeType::COMMAND && !node.label.empty()) {
      std::string key = node_type_string(node.type) + "::" + node.label;
      label_groups[key].push_back(id);
    }
  }

  size_t merged = 0;
  for (const auto &[key, ids] : label_groups) {
    if (ids.size() > 1) {
      const std::string &keep_id = ids[0];
      for (size_t i = 1; i < ids.size(); ++i) {
        const std::string &remove_id = ids[i];
        // Move any edges from remove_id to keep_id
        if (adj_.count(remove_id)) {
          for (auto &[target, edge] : adj_[remove_id]) {
            // Don't duplicate edges
            bool exists = false;
            for (auto &[t, _] : adj_[keep_id]) {
              if (t == target) {
                exists = true;
                break;
              }
            }
            if (!exists) {
              adj_[keep_id].emplace_back(target, edge);
            }
          }
          adj_.erase(remove_id);
        }
        // Update incoming edges pointing to remove_id
        for (auto &[from, edges] : adj_) {
          for (auto &[target, edge] : edges) {
            if (target == remove_id) {
              target = keep_id;
            }
          }
        }
        nodes_.erase(remove_id);
        merged++;
        removed++;
      }
    }
  }

  if (merged > 0) {
    spdlog::info("CausalModel: prune merged {} duplicate node groups", merged);
  }

  // 3. Collapse high-confidence edges into summary nodes
  //    If a node only has outgoing edges with p > 0.95 and alpha > 50,
  //    mark the node itself as high-confidence
  for (auto &[id, node] : nodes_) {
    auto it = adj_.find(id);
    if (it != adj_.end() && !it->second.empty()) {
      bool all_high = true;
      double avg_p = 0.0;
      for (const auto &[_, edge] : it->second) {
        avg_p += edge.probability();
        if (edge.alpha < 50 || edge.probability() < 0.95) {
          all_high = false;
        }
      }
      avg_p /= it->second.size();
      if (all_high && avg_p > 0.95) {
        node.verified = true;
        spdlog::debug("CausalModel: collapsed '{}' as verified (avg_p={:.3f})",
                      id, avg_p);
      }
    }
  }

  spdlog::info("CausalModel: prune complete — removed {} nodes, {} remaining",
               removed, nodes_.size());
  return removed;
}

json CausalModel::to_json() const {
  std::shared_lock lock(mutex_);
  json j;
  j["nodes"] = json::array();
  for (const auto &[id, node] : nodes_) {
    json nj;
    nj["id"] = id;
    nj["type"] = static_cast<int>(node.type);
    nj["type_str"] = node_type_string(node.type);
    nj["label"] = node.label;
    nj["verified"] = node.verified;
    nj["latent"] = node.latent;
    j["nodes"].push_back(nj);
  }

  j["edges"] = json::array();
  for (const auto &[from, edges] : adj_) {
    for (const auto &[to, edge] : edges) {
      json ej;
      ej["from"] = from;
      ej["to"] = to;
      ej["relation"] = edge.relation;
      ej["alpha"] = edge.alpha;
      ej["beta"] = edge.beta;
      ej["probability"] = edge.probability();
      ej["status"] = edge_status_string(edge.status);
      ej["provenance"] = provenance_string(edge.provenance);
      if (!edge.mechanism.empty())
        ej["mechanism"] = edge.mechanism;
      if (!edge.precondition.empty())
        ej["precondition"] = edge.precondition;
      if (!edge.postcondition.empty())
        ej["postcondition"] = edge.postcondition;
      j["edges"].push_back(ej);
    }
  }

  return j;
}

CausalModel CausalModel::from_json(const json &j) {
  CausalModel model;

  // Load nodes
  if (j.contains("nodes")) {
    for (const auto &nj : j["nodes"]) {
      auto type = static_cast<NodeType>(
          nj.value("type", static_cast<int>(NodeType::ABSTRACT)));
      model.add_node(nj["id"], type, nj.value("label", ""),
                     nj.value("verified", false), nj.value("latent", false));
    }
  }

  // Load edges
  if (j.contains("edges")) {
    for (const auto &ej : j["edges"]) {
      model.add_edge(ej["from"], ej["to"], ej.value("relation", "causes"), ProvenanceType::SANDBOX);
      auto *edge = model.get_edge(ej["from"], ej["to"]);
      if (edge) {
        edge->alpha = ej.value("alpha", 1.0);
        edge->beta = ej.value("beta", 1.0);
        // Deserialize new Phase 1 fields — default to VERIFIED/SANDBOX for
        // backwards compatibility with pre-Phase-1 saved graphs
        std::string status_str = ej.value("status", "verified");
        if (status_str == "hypothesized")
          edge->status = EdgeStatus::HYPOTHESIZED;
        else if (status_str == "refuted")
          edge->status = EdgeStatus::REFUTED;
        else if (status_str == "stale")
          edge->status = EdgeStatus::STALE;
        else
          edge->status = EdgeStatus::VERIFIED;

        std::string prov_str = ej.value("provenance", "sandbox");
        if (prov_str == "llm_hypothesis")
          edge->provenance = ProvenanceType::LLM_HYPOTHESIS;
        else if (prov_str == "user_correction")
          edge->provenance = ProvenanceType::USER_CORRECTION;
        else if (prov_str == "pattern_inferred")
          edge->provenance = ProvenanceType::PATTERN_INFERRED;
        else
          edge->provenance = ProvenanceType::SANDBOX;

        edge->mechanism = ej.value("mechanism", "");
        edge->precondition = ej.value("precondition", "");
        edge->postcondition = ej.value("postcondition", "");
      }
    }
  }

  return model;
}

void CausalModel::save_to_db(const std::string &db_path) {
  sqlite3 *db;
  int rc = sqlite3_open(db_path.c_str(), &db);
  if (rc != SQLITE_OK) {
    spdlog::error("CausalModel: failed to open '{}' for save: {}", db_path,
                  sqlite3_errmsg(db));
    return;
  }

  // Create table if needed
  const char *create_sql = R"(
    CREATE TABLE IF NOT EXISTS causal_graph (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      graph_json TEXT NOT NULL
    );
  )";
  char *err = nullptr;
  sqlite3_exec(db, create_sql, nullptr, nullptr, &err);
  if (err) {
    spdlog::error("CausalModel: schema creation failed: {}", err);
    sqlite3_free(err);
    sqlite3_close(db);
    return;
  }

  // Upsert the graph state
  json graph_json = to_json();
  std::string json_str = graph_json.dump();

  const char *upsert_sql = R"(
    INSERT OR REPLACE INTO causal_graph (id, graph_json) VALUES (1, ?);
  )";
  sqlite3_stmt *stmt;
  rc = sqlite3_prepare_v2(db, upsert_sql, -1, &stmt, nullptr);
  if (rc == SQLITE_OK) {
    sqlite3_bind_text(stmt, 1, json_str.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_step(stmt);
    sqlite3_finalize(stmt);
    spdlog::info("CausalModel: saved {} nodes, {} edges to '{}'", node_count(),
                 edge_count(), db_path);
  }

  sqlite3_close(db);
}

CausalModel CausalModel::load_from_db(const std::string &db_path) {
  sqlite3 *db;
  int rc = sqlite3_open(db_path.c_str(), &db);
  if (rc != SQLITE_OK) {
    spdlog::debug("CausalModel: no existing database at '{}'", db_path);
    return CausalModel();
  }

  // Check if table exists
  const char *check_sql = R"(
    SELECT graph_json FROM causal_graph WHERE id = 1;
  )";
  sqlite3_stmt *stmt;
  rc = sqlite3_prepare_v2(db, check_sql, -1, &stmt, nullptr);
  if (rc != SQLITE_OK) {
    sqlite3_close(db);
    return CausalModel();
  }

  CausalModel model;
  rc = sqlite3_step(stmt);
  if (rc == SQLITE_ROW) {
    const char *json_str =
        reinterpret_cast<const char *>(sqlite3_column_text(stmt, 0));
    if (json_str) {
      try {
        auto j = json::parse(json_str);
        model = from_json(j);
        spdlog::info("CausalModel: loaded {} nodes, {} edges from '{}'",
                     model.node_count(), model.edge_count(), db_path);
      } catch (const std::exception &e) {
        spdlog::error("CausalModel: failed to parse graph JSON: {}", e.what());
      }
    }
  }
  sqlite3_finalize(stmt);
  sqlite3_close(db);

  return model;
}

const std::vector<std::pair<std::string, CausalEdge>> *
CausalModel::get_edges(const std::string &from) const {
  std::shared_lock lock(mutex_);
  auto it = adj_.find(from);
  if (it == adj_.end())
    return nullptr;
  return &it->second;
}

std::vector<std::pair<std::string, CausalEdge>>
CausalModel::incoming_edges(const std::string &to) const {
  std::shared_lock lock(mutex_);
  std::vector<std::pair<std::string, CausalEdge>> result;
  for (const auto &[from, edges] : adj_) {
    for (const auto &[target, edge] : edges) {
      if (target == to) {
        result.emplace_back(from, edge);
      }
    }
  }
  return result;
}

std::vector<std::pair<std::string, CausalEdge>>
CausalModel::predict_chain(const std::string &start_node, int max_depth) const {
  std::shared_lock lock(mutex_);
  std::vector<std::pair<std::string, CausalEdge>> results;
  std::unordered_set<std::string> visited;

  // BFS from start_node, following all outgoing edges up to max_depth
  std::vector<std::pair<std::string, int>> frontier = {{start_node, 0}};
  visited.insert(start_node);

  size_t idx = 0;
  while (idx < frontier.size()) {
    auto [current, depth] = frontier[idx++];

    if (depth > 0) {
      // Add direct outcomes from start_node and chained ones
      auto edges = predict(current);
      for (const auto &[target, edge] : edges) {
        results.emplace_back(target, edge);
      }
    }

    if (depth < max_depth) {
      auto edges = predict(current);
      for (const auto &[target, edge] : edges) {
        if (visited.find(target) == visited.end() &&
            target.find("_docs") == std::string::npos &&
            target.find("concept:") == std::string::npos &&
            target.find("_verified") == std::string::npos) {
          visited.insert(target);
          frontier.emplace_back(target, depth + 1);
        }
      }
    }
  }

  return results;
}

std::string CausalModel::find_successor(const std::string &from,
                                        const std::string &relation) const {
  std::shared_lock lock(mutex_);
  auto it = adj_.find(from);
  if (it == adj_.end())
    return "";
  for (const auto &[target, edge] : it->second) {
    if (edge.relation == relation)
      return target;
  }
  return "";
}

void CausalModel::dump() const {
  std::shared_lock lock(mutex_);
  spdlog::info("=== CausalModel Dump ===");
  spdlog::info("Nodes: {}", nodes_.size());
  for (const auto &[id, node] : nodes_) {
    std::string flags;
    if (node.verified)
      flags += " [verified]";
    if (node.latent)
      flags += " [latent]";
    spdlog::info("  {} ({}){}", id, node_type_string(node.type), flags);
  }
  spdlog::info("Edges:");
  for (const auto &[from, edges] : adj_) {
    for (const auto &[to, edge] : edges) {
      std::string extra;
      extra += " [" + edge_status_string(edge.status) + "]";
      extra += " [" + provenance_string(edge.provenance) + "]";
      if (!edge.mechanism.empty())
        extra += " why=\"" + edge.mechanism + "\"";
      spdlog::info("  {} -> {} (p={:.3f}, u={:.4f}){}", from, to,
                   edge.probability(), edge.uncertainty(), extra);
    }
  }
}

} // namespace neaigon