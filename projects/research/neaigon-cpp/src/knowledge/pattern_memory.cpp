#include "pattern_memory.hpp"
#include <algorithm>
#include <cctype>
#include <cmath>
#include <spdlog/spdlog.h>
#include <sstream>
#include <unordered_set>

namespace neaigon {

PatternMemory::PatternMemory(const std::string &db_path) : db_path_(db_path) {
  int rc = sqlite3_open(db_path_.c_str(), &db_);
  if (rc != SQLITE_OK) {
    spdlog::error("PatternMemory: failed to open '{}': {}", db_path_,
                  sqlite3_errmsg(db_));
    throw std::runtime_error("Failed to open database: " + db_path_);
  }
  prepare_db();
  spdlog::info("PatternMemory: opened '{}'", db_path_);
}

PatternMemory::~PatternMemory() { close(); }

void PatternMemory::prepare_db() {
  const char *sql = R"(
        CREATE TABLE IF NOT EXISTS episodes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL DEFAULT (datetime('now')),
            intent_json TEXT NOT NULL,
            action_json TEXT NOT NULL,
            prediction_json TEXT DEFAULT '{}',
            observation_json TEXT NOT NULL,
            context_json TEXT DEFAULT '',
            learning_delta TEXT DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS idx_episodes_timestamp
            ON episodes(timestamp DESC);
    )";

  char *err = nullptr;
  int rc = sqlite3_exec(db_, sql, nullptr, nullptr, &err);
  if (rc != SQLITE_OK) {
    std::string msg =
        "PatternMemory: schema creation failed: " + std::string(err);
    sqlite3_free(err);
    spdlog::error(msg);
    throw std::runtime_error(msg);
  }

  // Try to add FTS5 virtual table (may not be available)
  const char *fts_sql = R"(
        CREATE VIRTUAL TABLE IF NOT EXISTS episode_fts USING fts5(
            content, intent, observation
        );
    )";
  err = nullptr;
  rc = sqlite3_exec(db_, fts_sql, nullptr, nullptr, &err);
  if (rc != SQLITE_OK) {
    spdlog::warn("PatternMemory: FTS5 not available ({}), continuing without "
                 "full-text search",
                 err ? err : "unknown");
    sqlite3_free(err);
  }
}

int64_t PatternMemory::store(const Episode &episode) {
  const char *sql = R"(
        INSERT INTO episodes (intent_json, action_json, prediction_json,
                              observation_json, context_json, learning_delta)
        VALUES (?, ?, ?, ?, ?, ?)
    )";

  sqlite3_stmt *stmt;
  int rc = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
  if (rc != SQLITE_OK) {
    spdlog::error("PatternMemory: prepare failed: {}", sqlite3_errmsg(db_));
    return -1;
  }

  auto intent_str = episode.intent.to_json().dump();
  auto action_str = episode.action.to_json().dump();
  auto pred_str = episode.prediction.to_json().dump();
  auto obs_str = episode.observation.to_json().dump();

  sqlite3_bind_text(stmt, 1, intent_str.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_text(stmt, 2, action_str.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_text(stmt, 3, pred_str.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_text(stmt, 4, obs_str.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_text(stmt, 5, episode.context.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_text(stmt, 6, episode.learning_delta.c_str(), -1,
                    SQLITE_TRANSIENT);

  rc = sqlite3_step(stmt);
  sqlite3_finalize(stmt);

  if (rc != SQLITE_DONE) {
    spdlog::error("PatternMemory: insert failed: {}", sqlite3_errmsg(db_));
    return -1;
  }

  int64_t id = sqlite3_last_insert_rowid(db_);

  // Also insert into FTS index (best-effort)
  std::string fts_sql =
      "INSERT INTO episode_fts (rowid, content, intent, observation) "
      "VALUES (?, ?, ?, ?)";
  sqlite3_stmt *fts_stmt;
  if (sqlite3_prepare_v2(db_, fts_sql.c_str(), -1, &fts_stmt, nullptr) ==
      SQLITE_OK) {
    std::string intent_text = episode.intent.raw_text.empty()
                                  ? episode.intent.tool
                                  : episode.intent.raw_text;
    sqlite3_bind_int64(fts_stmt, 1, id);
    sqlite3_bind_text(fts_stmt, 2, episode.context.c_str(), -1,
                      SQLITE_TRANSIENT);
    sqlite3_bind_text(fts_stmt, 3, intent_text.c_str(), -1, SQLITE_TRANSIENT);
    sqlite3_bind_text(fts_stmt, 4, episode.observation.stdout_str.c_str(), -1,
                      SQLITE_TRANSIENT);
    sqlite3_step(fts_stmt);
    sqlite3_finalize(fts_stmt);
  }

  spdlog::debug("PatternMemory: stored episode {}", id);
  return id;
}

Episode PatternMemory::retrieve(int64_t id) {
  const char *sql = "SELECT * FROM episodes WHERE id = ?";
  sqlite3_stmt *stmt;
  Episode ep;

  int rc = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
  if (rc != SQLITE_OK)
    return ep;

  sqlite3_bind_int64(stmt, 1, id);
  rc = sqlite3_step(stmt);
  if (rc == SQLITE_ROW) {
    ep = row_to_episode(stmt);
  }
  sqlite3_finalize(stmt);
  return ep;
}

std::vector<Episode> PatternMemory::recent(int limit) {
  const char *sql = "SELECT * FROM episodes ORDER BY id DESC LIMIT ?";
  sqlite3_stmt *stmt;
  std::vector<Episode> episodes;

  int rc = sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr);
  if (rc != SQLITE_OK)
    return episodes;

  sqlite3_bind_int(stmt, 1, limit);
  while ((rc = sqlite3_step(stmt)) == SQLITE_ROW) {
    episodes.push_back(row_to_episode(stmt));
  }
  sqlite3_finalize(stmt);
  return episodes;
}

std::vector<Episode> PatternMemory::search(const std::string &query,
                                           int limit) {
  std::vector<Episode> results;
  const char *sql = R"(
    SELECT episodes.* FROM episodes
    JOIN episode_fts ON episodes.id = episode_fts.rowid
    WHERE episode_fts MATCH ?
    ORDER BY rank
    LIMIT ?
  )";

  sqlite3_stmt *stmt;
  if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) != SQLITE_OK) {
    return results;
  }

  sqlite3_bind_text(stmt, 1, query.c_str(), -1, SQLITE_TRANSIENT);
  sqlite3_bind_int(stmt, 2, limit);

  while (sqlite3_step(stmt) == SQLITE_ROW) {
    results.push_back(row_to_episode(stmt));
  }
  sqlite3_finalize(stmt);
  return results;
}

// -------------------------------------------------------------------
// TF-IDF similarity search (Task 1.1)
// -------------------------------------------------------------------

std::vector<std::string> PatternMemory::tokenize(const std::string &text) {
  std::vector<std::string> tokens;
  std::string current;
  for (char c : text) {
    if (std::isalnum(c) || c == '_' || c == '.' || c == '-' || c == '/') {
      current += std::tolower(c);
    } else if (!current.empty()) {
      tokens.push_back(current);
      current.clear();
    }
  }
  if (!current.empty())
    tokens.push_back(current);
  return tokens;
}

PatternMemory::TfIdfVector PatternMemory::compute_tfidf(
    const std::string &text,
    const std::unordered_map<std::string, double> &idf) {
  TfIdfVector vec;
  auto tokens = tokenize(text);

  // Term frequency (raw count, normalized)
  std::unordered_map<std::string, int> freq;
  for (const auto &t : tokens)
    freq[t]++;
  double max_freq = 0;
  for (const auto &[_, f] : freq) {
    if (f > max_freq)
      max_freq = static_cast<double>(f);
  }
  if (max_freq == 0)
    return vec;

  for (const auto &[term, count] : freq) {
    double tf = 0.5 + 0.5 * (static_cast<double>(count) / max_freq);
    double idf_val = 1.0; // default if not in global IDF
    auto it = idf.find(term);
    if (it != idf.end() && it->second > 0) {
      idf_val = std::log(1.0 + (1.0 / it->second));
    }
    vec.weights[term] = tf * idf_val;
  }
  return vec;
}

std::unordered_map<std::string, double> PatternMemory::compute_idf() {
  std::unordered_map<std::string, double> df; // document frequency
  int64_t total_docs = count();

  // Query all observations and intents
  const char *sql =
      "SELECT intent_json, observation_json FROM episodes LIMIT 5000";
  sqlite3_stmt *stmt;
  if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) != SQLITE_OK) {
    return df;
  }

  while (sqlite3_step(stmt) == SQLITE_ROW) {
    std::string combined;
    if (sqlite3_column_type(stmt, 0) == SQLITE_TEXT) {
      combined += reinterpret_cast<const char *>(sqlite3_column_text(stmt, 0));
    }
    if (sqlite3_column_type(stmt, 1) == SQLITE_TEXT) {
      combined += " ";
      combined += reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
    }

    auto tokens = tokenize(combined);
    std::unordered_set<std::string> seen;
    for (const auto &t : tokens)
      seen.insert(t);
    for (const auto &t : seen)
      df[t] += 1.0;
  }
  sqlite3_finalize(stmt);

  // Convert to IDF: log(N / df)
  std::unordered_map<std::string, double> idf;
  for (const auto &[term, doc_count] : df) {
    idf[term] = std::log(static_cast<double>(total_docs) / (1.0 + doc_count));
  }
  return idf;
}

double PatternMemory::cosine_similarity(const TfIdfVector &a,
                                        const TfIdfVector &b) {
  double dot = 0, norm_a = 0, norm_b = 0;
  for (const auto &[term, w] : a.weights) {
    norm_a += w * w;
    auto it = b.weights.find(term);
    if (it != b.weights.end())
      dot += w * it->second;
  }
  for (const auto &[_, w] : b.weights)
    norm_b += w * w;
  if (norm_a == 0 || norm_b == 0)
    return 0;
  return dot / (std::sqrt(norm_a) * std::sqrt(norm_b));
}

std::vector<std::pair<Episode, double>>
PatternMemory::similarity_search(const Intent &intent, int limit) {
  std::vector<std::pair<Episode, double>> scored;

  // Build query text from intent
  std::string query_text = intent.tool;
  for (const auto &p : intent.parameters)
    query_text += " " + p;
  if (!intent.raw_text.empty())
    query_text += " " + intent.raw_text;

  auto idf = compute_idf();
  auto query_vec = compute_tfidf(query_text, idf);

  // Score all episodes (capped at 1000 for performance)
  const char *sql = "SELECT * FROM episodes ORDER BY id DESC LIMIT 1000";
  sqlite3_stmt *stmt;
  if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) != SQLITE_OK) {
    return scored;
  }

  while (sqlite3_step(stmt) == SQLITE_ROW) {
    auto ep = row_to_episode(stmt);

    // Build episode text from intent + observation
    std::string ep_text = ep.intent.tool;
    for (const auto &p : ep.intent.parameters)
      ep_text += " " + p;
    ep_text += " " + ep.observation.stdout_str;
    ep_text += " " + ep.observation.stderr_str;

    auto ep_vec = compute_tfidf(ep_text, idf);
    double sim = cosine_similarity(query_vec, ep_vec);

    if (sim > 0.01) { // threshold to filter noise
      scored.emplace_back(std::move(ep), sim);
    }
  }
  sqlite3_finalize(stmt);

  // Sort by similarity descending
  std::sort(scored.begin(), scored.end(),
            [](const auto &a, const auto &b) { return a.second > b.second; });

  if (scored.size() > static_cast<size_t>(limit))
    scored.resize(limit);

  spdlog::debug("PatternMemory: similarity search found {} matches for '{}'",
                scored.size(), intent.tool);
  return scored;
}

int64_t PatternMemory::count() {
  const char *sql = "SELECT COUNT(*) FROM episodes";
  sqlite3_stmt *stmt;
  int64_t cnt = 0;

  if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) == SQLITE_OK) {
    if (sqlite3_step(stmt) == SQLITE_ROW) {
      cnt = sqlite3_column_int64(stmt, 0);
    }
    sqlite3_finalize(stmt);
  }
  return cnt;
}

std::pair<int64_t, int64_t> PatternMemory::compress() {
  // Compute per-command aggregate statistics
  const char *sql = R"(
    SELECT
      json_extract(intent_json, '$.tool') AS cmd,
      COUNT(*) AS total,
      SUM(CASE WHEN json_extract(observation_json, '$.exit_code') = 0 THEN 1 ELSE 0 END) AS successes
    FROM episodes
    WHERE intent_json IS NOT NULL
    GROUP BY cmd
    ORDER BY total DESC
  )";
  sqlite3_stmt *stmt;
  int64_t total = 0;
  int64_t groups = 0;

  if (sqlite3_prepare_v2(db_, sql, -1, &stmt, nullptr) == SQLITE_OK) {
    while (sqlite3_step(stmt) == SQLITE_ROW) {
      total += sqlite3_column_int64(stmt, 1);
      groups++;
      const char *cmd =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 0));
      int64_t count = sqlite3_column_int64(stmt, 1);
      int64_t successes = sqlite3_column_int64(stmt, 2);
      spdlog::debug("PatternMemory: compress '{}': {} episodes, {}% success",
                    cmd ? cmd : "?", count,
                    count > 0 ? (int)(100.0 * successes / count) : 0);
    }
    sqlite3_finalize(stmt);
  }

  spdlog::info("PatternMemory: compress complete — {} episodes in {} groups",
               total, groups);
  return {total, groups};
}

void PatternMemory::close() {
  if (db_) {
    sqlite3_close(db_);
    db_ = nullptr;
    spdlog::info("PatternMemory: closed");
  }
}

Episode PatternMemory::row_to_episode(sqlite3_stmt *stmt) {
  Episode ep;
  ep.id = sqlite3_column_int64(stmt, 0);
  if (sqlite3_column_type(stmt, 1) == SQLITE_TEXT) {
    ep.timestamp = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 1));
  }

  try {
    if (sqlite3_column_type(stmt, 2) == SQLITE_TEXT) {
      auto j = json::parse(
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 2)));
      ep.intent = Intent::from_json(j);
    }
    if (sqlite3_column_type(stmt, 3) == SQLITE_TEXT) {
      auto j = json::parse(
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 3)));
      ep.action = Action::from_json(j);
    }
    if (sqlite3_column_type(stmt, 4) == SQLITE_TEXT) {
      auto j = json::parse(
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 4)));
      if (!j.empty())
        ep.prediction = Prediction::from_json(j);
    }
    if (sqlite3_column_type(stmt, 5) == SQLITE_TEXT) {
      auto j = json::parse(
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 5)));
      ep.observation = Observation::from_json(j);
    }
    if (sqlite3_column_type(stmt, 6) == SQLITE_TEXT) {
      ep.context = reinterpret_cast<const char *>(sqlite3_column_text(stmt, 6));
    }
    if (sqlite3_column_type(stmt, 7) == SQLITE_TEXT) {
      ep.learning_delta =
          reinterpret_cast<const char *>(sqlite3_column_text(stmt, 7));
    }
  } catch (const std::exception &e) {
    spdlog::warn("PatternMemory: failed to parse episode {}: {}", ep.id,
                 e.what());
  }

  return ep;
}

} // namespace neaigon