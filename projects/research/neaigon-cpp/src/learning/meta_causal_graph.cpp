#include "learning/meta_causal_graph.hpp"

#include <algorithm>
#include <cmath>
#include <ctime>
#include <iomanip>
#include <spdlog/spdlog.h>
#include <sqlite3.h>
#include <sstream>

namespace neaigon {

// ===================================================================
// MetaEdge
// ===================================================================

double MetaEdge::probability() const { return alpha / (alpha + beta); }

double MetaEdge::uncertainty() const {
  // Variance of Beta distribution: (a * b) / ((a+b)^2 * (a+b+1))
  double n = alpha + beta;
  return (alpha * beta) / (n * n * (n + 1.0));
}

void MetaEdge::observe(bool success) {
  if (success) {
    alpha += 1.0;
  } else {
    beta += 1.0;
  }
}

double MetaEdge::expected_information_gain() const {
  // Thompson sampling score: use uncertainty as the information gain proxy
  // But weight by how balanced the outcome is (most gain when near 50%)
  double p = probability();
  double balance_penalty = 4.0 * p * (1.0 - p); // max at p=0.5
  return uncertainty() * balance_penalty;
}

json MetaEdge::to_json() const {
  return {{"antecedent", antecedent},
          {"consequent", consequent},
          {"relation", relation},
          {"alpha", alpha},
          {"beta", beta},
          {"supporting_episodes", supporting_episodes}};
}

MetaEdge MetaEdge::from_json(const json &j) {
  MetaEdge e;
  e.antecedent = j.value("antecedent", "");
  e.consequent = j.value("consequent", "");
  e.relation = j.value("relation", "improves");
  e.alpha = j.value("alpha", 1.0);
  e.beta = j.value("beta", 1.0);
  if (j.contains("supporting_episodes")) {
    e.supporting_episodes =
        j["supporting_episodes"].get<std::vector<std::string>>();
  }
  return e;
}

// ===================================================================
// VerificationGap
// ===================================================================

json VerificationGap::to_json() const {
  return {{"claim", claim},
          {"command", command},
          {"sandbox_constraint", sandbox_constraint},
          {"proxy_claim", proxy_claim},
          {"proxy_confidence", proxy_confidence},
          {"extrapolated_confidence", extrapolated_confidence},
          {"recorded_at", recorded_at}};
}

VerificationGap VerificationGap::from_json(const json &j) {
  VerificationGap g;
  g.claim = j.value("claim", "");
  g.command = j.value("command", "");
  g.sandbox_constraint = j.value("sandbox_constraint", "");
  g.proxy_claim = j.value("proxy_claim", "");
  g.proxy_confidence = j.value("proxy_confidence", 0.0);
  g.extrapolated_confidence = j.value("extrapolated_confidence", 0.0);
  g.recorded_at = j.value("recorded_at", "");
  return g;
}

// ===================================================================
// MetaCausalGraph
// ===================================================================

// Default strategy templates — these are the strategies the engine
// monitors and learns about across build episodes.
const std::vector<std::string> MetaCausalGraph::kDefaultStrategies = {
    "generate_one_file_per_compile",
    "generate_all_files_then_compile",
    "explicit_db_migration_step",
    "no_db_migration",
    "writing_unit_tests_before_integration",
    "no_unit_tests",
    "splitting_long_functions",
    "declaring_interfaces_before_implementations",
    "explicit_error_types",
    "parameterized_queries",
    "string_interpolation_in_sql",
    "lint_before_build",
    "security_scan_before_deploy",
};

const std::vector<std::string> MetaCausalGraph::kDefaultOutcomes = {
    "fewer_build_errors",      "faster_compilation",   "reduced_linter_errors",
    "integration_test_passed", "schema_corruption",    "fewer_runtime_panics",
    "no_sql_injection",        "security_scan_passed",
};

MetaCausalGraph::MetaCausalGraph() {
  // Initialize with empty edges map and gaps vector
}

void MetaCausalGraph::add_edge(const std::string &antecedent,
                               const std::string &consequent,
                               const std::string &relation) {
  // Check if edge already exists
  auto &vec = edges_[antecedent];
  for (auto &[c, e] : vec) {
    if (c == consequent) {
      return; // Already exists
    }
  }
  MetaEdge edge;
  edge.antecedent = antecedent;
  edge.consequent = consequent;
  edge.relation = relation;
  vec.emplace_back(consequent, edge);
  spdlog::info("MetaCausalGraph: added edge '{}' --[{}]--> '{}'", antecedent,
               relation, consequent);
}

bool MetaCausalGraph::has_edge(const std::string &antecedent,
                               const std::string &consequent) const {
  auto it = edges_.find(antecedent);
  if (it == edges_.end())
    return false;
  for (const auto &[c, _] : it->second) {
    if (c == consequent)
      return true;
  }
  return false;
}

MetaEdge *MetaCausalGraph::get_edge(const std::string &antecedent,
                                    const std::string &consequent) {
  auto it = edges_.find(antecedent);
  if (it == edges_.end())
    return nullptr;
  for (auto &[c, e] : it->second) {
    if (c == consequent)
      return &e;
  }
  return nullptr;
}

void MetaCausalGraph::observe_strategy(const std::string &antecedent,
                                       const std::string &consequent,
                                       bool success,
                                       const std::string &episode_id) {
  // Ensure edge exists
  if (!has_edge(antecedent, consequent)) {
    add_edge(antecedent, consequent);
  }
  // Update the edge
  auto *edge = get_edge(antecedent, consequent);
  if (edge) {
    edge->observe(success);
    if (!episode_id.empty()) {
      edge->supporting_episodes.push_back(episode_id);
    }
    spdlog::info("MetaCausalGraph: observed '{}' -> '{}' = {} (alpha={:.1f}, "
                 "beta={:.1f}, p={:.3f})",
                 antecedent, consequent, success ? "success" : "failure",
                 edge->alpha, edge->beta, edge->probability());
  }
}

std::vector<std::pair<std::string, MetaEdge>>
MetaCausalGraph::predict(const std::string &antecedent) const {
  auto it = edges_.find(antecedent);
  if (it == edges_.end())
    return {};
  return it->second;
}

std::tuple<std::string, std::string, MetaEdge>
MetaCausalGraph::most_uncertain_edge() const {
  std::string best_a, best_c;
  MetaEdge best_edge;
  double max_uncertainty = -1.0;

  for (const auto &[antecedent, vec] : edges_) {
    for (const auto &[consequent, edge] : vec) {
      double u = edge.uncertainty();
      if (u > max_uncertainty) {
        max_uncertainty = u;
        best_a = antecedent;
        best_c = consequent;
        best_edge = edge;
      }
    }
  }
  return {best_a, best_c, best_edge};
}

void MetaCausalGraph::record_gap(const VerificationGap &gap) {
  gaps_.push_back(gap);
  spdlog::info("MetaCausalGraph: recorded verification gap for '{}': {} (proxy "
               "confidence={:.3f})",
               gap.command, gap.claim, gap.proxy_confidence);
}

std::vector<VerificationGap> MetaCausalGraph::get_gaps() const { return gaps_; }

std::vector<VerificationGap>
MetaCausalGraph::get_gaps_for_command(const std::string &command) const {
  std::vector<VerificationGap> result;
  for (const auto &g : gaps_) {
    if (g.command == command) {
      result.push_back(g);
    }
  }
  return result;
}

double
MetaCausalGraph::extrapolate_confidence(double proxy_confidence,
                                        double extrapolation_factor) const {
  // Bayesian extrapolation:
  // Given a proxy experiment with confidence p over n trials,
  // extrapolate to the full-scale claim by applying a penalty
  // based on how far the proxy is from the real scenario.
  //
  // The formula: extrapolated = p / (1 + (factor - 1) * (1 - p))
  // This means: if p=0.9 and factor=1.0, result=0.9 (no penalty)
  //                      factor=1.5, result=0.857 (penalty applied)
  //                      factor=3.0, result=0.75 (heavy penalty)
  //
  // The factor represents how much less confident we are because
  // the proxy doesn't fully capture the real scenario.
  // Larger factors = more penalty = lower extrapolated confidence.
  double clamped_p = std::max(0.0, std::min(1.0, proxy_confidence));
  double penalty = (extrapolation_factor - 1.0) * (1.0 - clamped_p);
  return clamped_p / (1.0 + penalty);
}

void MetaCausalGraph::observe_build_strategy(const std::string &strategy_name,
                                             bool build_succeeded,
                                             const std::string &episode_id) {
  // Record strategy -> build outcome edges
  observe_strategy(strategy_name, "integration_test_passed", build_succeeded,
                   episode_id);
  if (build_succeeded) {
    observe_strategy(strategy_name, "fewer_build_errors", true, episode_id);
  }
}

std::vector<MetaCausalGraph::MetaExperiment>
MetaCausalGraph::suggest_meta_experiments(double min_uncertainty) const {
  std::vector<MetaExperiment> suggestions;

  // Find strategies with high uncertainty across outcomes
  for (const auto &strategy : kDefaultStrategies) {
    auto it = edges_.find(strategy);
    if (it == edges_.end()) {
      // Strategy not yet observed — suggest testing it
      suggestions.push_back(
          {strategy, "", "fewer_build_errors", 1.0,
           "Test strategy '" + strategy +
               "' which has not been evaluated yet (max uncertainty)"});
      continue;
    }
    for (const auto &[consequent, edge] : it->second) {
      if (edge.uncertainty() >= min_uncertainty) {
        suggestions.push_back(
            {strategy, "", consequent, edge.uncertainty(),
             "Test strategy '" + strategy + "' -> '" + consequent +
                 "' (uncertainty=" + std::to_string(edge.uncertainty()) + ")"});
      }
    }
  }

  // Sort by uncertainty descending
  std::sort(suggestions.begin(), suggestions.end(),
            [](const MetaExperiment &a, const MetaExperiment &b) {
              return a.current_uncertainty > b.current_uncertainty;
            });

  return suggestions;
}

std::vector<std::tuple<std::string, std::string, MetaEdge>>
MetaCausalGraph::all_edges() const {
  std::vector<std::tuple<std::string, std::string, MetaEdge>> result;
  for (const auto &[antecedent, vec] : edges_) {
    for (const auto &[consequent, edge] : vec) {
      result.emplace_back(antecedent, consequent, edge);
    }
  }
  return result;
}

// ===================================================================
// Persistence
// ===================================================================

json MetaCausalGraph::to_json() const {
  json gaps_json = json::array();
  for (const auto &g : gaps_) {
    gaps_json.push_back(g.to_json());
  }

  json edges_json = json::array();
  for (const auto &[antecedent, vec] : edges_) {
    for (const auto &[consequent, edge] : vec) {
      edges_json.push_back(edge.to_json());
    }
  }

  return {{"edges", edges_json}, {"gaps", gaps_json}};
}

MetaCausalGraph MetaCausalGraph::from_json(const json &j) {
  MetaCausalGraph mg;

  if (j.contains("edges")) {
    for (const auto &ej : j["edges"]) {
      auto edge = MetaEdge::from_json(ej);
      mg.add_edge(edge.antecedent, edge.consequent, edge.relation);
      auto *e = mg.get_edge(edge.antecedent, edge.consequent);
      if (e) {
        e->alpha = edge.alpha;
        e->beta = edge.beta;
        e->supporting_episodes = edge.supporting_episodes;
      }
    }
  }

  if (j.contains("gaps")) {
    for (const auto &gj : j["gaps"]) {
      mg.gaps_.push_back(VerificationGap::from_json(gj));
    }
  }

  return mg;
}

void MetaCausalGraph::save_to_db(const std::string &db_path) {
  sqlite3 *db = nullptr;
  if (sqlite3_open(db_path.c_str(), &db) != SQLITE_OK) {
    spdlog::error("MetaCausalGraph: failed to open db: {}", sqlite3_errmsg(db));
    if (db)
      sqlite3_close(db);
    return;
  }

  // Create table if not exist
  const char *create_sql = R"(
    CREATE TABLE IF NOT EXISTS meta_edges (
      antecedent TEXT NOT NULL,
      consequent TEXT NOT NULL,
      alpha REAL DEFAULT 1.0,
      beta REAL DEFAULT 1.0,
      relation TEXT DEFAULT 'improves',
      supporting_episodes TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      PRIMARY KEY (antecedent, consequent)
    );
    
    CREATE TABLE IF NOT EXISTS verification_gaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      claim TEXT NOT NULL,
      command TEXT NOT NULL,
      sandbox_constraint TEXT,
      proxy_claim TEXT,
      proxy_confidence REAL DEFAULT 0.0,
      extrapolated_confidence REAL DEFAULT 0.0,
      recorded_at TEXT DEFAULT (datetime('now'))
    );
  )";

  char *err = nullptr;
  if (sqlite3_exec(db, create_sql, nullptr, nullptr, &err) != SQLITE_OK) {
    spdlog::error("MetaCausalGraph: create table failed: {}", err);
    sqlite3_free(err);
    sqlite3_close(db);
    return;
  }

  // Save edges — use INSERT OR REPLACE
  const char *upsert_sql = R"(
    INSERT OR REPLACE INTO meta_edges 
    (antecedent, consequent, alpha, beta, relation, supporting_episodes, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
  )";

  sqlite3_stmt *stmt = nullptr;
  if (sqlite3_prepare_v2(db, upsert_sql, -1, &stmt, nullptr) != SQLITE_OK) {
    spdlog::error("MetaCausalGraph: prepare failed: {}", sqlite3_errmsg(db));
    sqlite3_close(db);
    return;
  }

  for (const auto &[antecedent, vec] : edges_) {
    for (const auto &[consequent, edge] : vec) {
      sqlite3_bind_text(stmt, 1, antecedent.c_str(), -1, SQLITE_TRANSIENT);
      sqlite3_bind_text(stmt, 2, consequent.c_str(), -1, SQLITE_TRANSIENT);
      sqlite3_bind_double(stmt, 3, edge.alpha);
      sqlite3_bind_double(stmt, 4, edge.beta);
      sqlite3_bind_text(stmt, 5, edge.relation.c_str(), -1, SQLITE_TRANSIENT);

      // Serialize supporting episodes as JSON array string
      json ep_json = json::array();
      for (const auto &ep : edge.supporting_episodes) {
        ep_json.push_back(ep);
      }
      std::string ep_str = ep_json.dump();
      sqlite3_bind_text(stmt, 6, ep_str.c_str(), -1, SQLITE_TRANSIENT);

      if (sqlite3_step(stmt) != SQLITE_DONE) {
        spdlog::error("MetaCausalGraph: insert failed: {}", sqlite3_errmsg(db));
      }
      sqlite3_reset(stmt);
    }
  }

  sqlite3_finalize(stmt);

  // Save gaps
  const char *gap_sql = R"(
    INSERT INTO verification_gaps 
    (claim, command, sandbox_constraint, proxy_claim, proxy_confidence, extrapolated_confidence)
    VALUES (?, ?, ?, ?, ?, ?)
  )";

  if (sqlite3_prepare_v2(db, gap_sql, -1, &stmt, nullptr) != SQLITE_OK) {
    spdlog::error("MetaCausalGraph: prepare gap stmt failed: {}",
                  sqlite3_errmsg(db));
    sqlite3_close(db);
    return;
  }

  for (const auto &gap : gaps_) {
    sqlite3_bind_text(stmt, 1, gap.claim.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 2, gap.command.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 3, gap.sandbox_constraint.c_str(), -1,
                      SQLITE_TRANSIENT);
    sqlite3_bind_text(stmt, 4, gap.proxy_claim.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_double(stmt, 5, gap.proxy_confidence);
    sqlite3_bind_double(stmt, 6, gap.extrapolated_confidence);

    if (sqlite3_step(stmt) != SQLITE_DONE) {
      spdlog::error("MetaCausalGraph: insert gap failed: {}",
                    sqlite3_errmsg(db));
    }
    sqlite3_reset(stmt);
  }

  sqlite3_finalize(stmt);
  sqlite3_close(db);

  spdlog::info("MetaCausalGraph: saved {} edges + {} gaps to {}", edges_.size(),
               gaps_.size(), db_path);
}

MetaCausalGraph MetaCausalGraph::load_from_db(const std::string &db_path) {
  MetaCausalGraph mg;

  sqlite3 *db = nullptr;
  if (sqlite3_open(db_path.c_str(), &db) != SQLITE_OK) {
    spdlog::warn("MetaCausalGraph: no existing db at {} — starting fresh",
                 db_path);
    if (db)
      sqlite3_close(db);
    return mg;
  }

  // Load edges
  const char *select_edges = R"(
    SELECT antecedent, consequent, alpha, beta, relation, supporting_episodes
    FROM meta_edges
  )";

  sqlite3_stmt *stmt = nullptr;
  if (sqlite3_prepare_v2(db, select_edges, -1, &stmt, nullptr) == SQLITE_OK) {
    while (sqlite3_step(stmt) == SQLITE_ROW) {
      std::string ant =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 0));
      std::string con =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
      double alpha = sqlite3_column_double(stmt, 2);
      double beta = sqlite3_column_double(stmt, 3);
      std::string rel =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4));
      std::string eps_str =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5));

      mg.add_edge(ant, con, rel);
      auto *e = mg.get_edge(ant, con);
      if (e) {
        e->alpha = alpha;
        e->beta = beta;
        try {
          auto ep_json = json::parse(eps_str);
          e->supporting_episodes = ep_json.get<std::vector<std::string>>();
        } catch (...) {
          // Ignore parse errors for supporting episodes
        }
      }
    }
  }
  sqlite3_finalize(stmt);

  // Load gaps
  const char *select_gaps = R"(
    SELECT claim, command, sandbox_constraint, proxy_claim, 
           proxy_confidence, extrapolated_confidence, recorded_at
    FROM verification_gaps
  )";

  if (sqlite3_prepare_v2(db, select_gaps, -1, &stmt, nullptr) == SQLITE_OK) {
    while (sqlite3_step(stmt) == SQLITE_ROW) {
      VerificationGap gap;
      gap.claim = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 0));
      gap.command =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
      gap.sandbox_constraint =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2));
      gap.proxy_claim =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3));
      gap.proxy_confidence = sqlite3_column_double(stmt, 4);
      gap.extrapolated_confidence = sqlite3_column_double(stmt, 5);
      gap.recorded_at =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6));
      mg.gaps_.push_back(gap);
    }
  }
  sqlite3_finalize(stmt);
  sqlite3_close(db);

  spdlog::info("MetaCausalGraph: loaded {} edges + {} gaps from {}",
               mg.edges_.size(), mg.gaps_.size(), db_path);
  return mg;
}

} // namespace neaigon