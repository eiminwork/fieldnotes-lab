#pragma once

#include "types.hpp"
#include <memory>
#include <sqlite3.h>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// PatternMemory — SQLite-backed append-only episodic store
// with TF-IDF similarity search (Task 1.1)
// -------------------------------------------------------------------
class PatternMemory {
public:
  explicit PatternMemory(const std::string &db_path = "neaigon.db");
  ~PatternMemory();

  // Store an episode, returns the new row ID
  int64_t store(const Episode &episode);

  // Retrieve a single episode by ID
  Episode retrieve(int64_t id);

  // Get the most recent N episodes
  std::vector<Episode> recent(int limit = 10);

  // Full-text search on episode content (SQLite FTS5)
  std::vector<Episode> search(const std::string &query, int limit = 10);

  // TF-IDF similarity search (Task 1.1 — replaces the no-op Retrieve step)
  // Returns episodes most similar to the given intent, scored by TF-IDF
  // cosine similarity over command tokens and observation text.
  std::vector<std::pair<Episode, double>>
  similarity_search(const Intent &intent, int limit = 5);

  // Total episode count
  int64_t count();

  // Compress/summarize episodes: compute aggregate statistics by command.
  // Returns (total_episodes, summary_nodes_created).
  std::pair<int64_t, int64_t> compress();

  // Close the database
  void close();

private:
  void prepare_db();
  Episode row_to_episode(sqlite3_stmt *stmt);

  // TF-IDF internals
  struct TfIdfVector {
    std::unordered_map<std::string, double> weights;
  };
  TfIdfVector compute_tfidf(const std::string &text,
                            const std::unordered_map<std::string, double> &idf);
  std::unordered_map<std::string, double> compute_idf();
  std::vector<std::string> tokenize(const std::string &text);
  double cosine_similarity(const TfIdfVector &a, const TfIdfVector &b);

  std::string db_path_;
  sqlite3 *db_ = nullptr;
};

} // namespace neaigon