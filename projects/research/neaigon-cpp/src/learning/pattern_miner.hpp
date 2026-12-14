#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// PatternMiner — Phase 3 (#5): Discovers latent patterns by mining
// experiment history. Finds option naming conventions, verb patterns,
// cross-command rules, and failure patterns.
// -------------------------------------------------------------------
class PatternMiner {
public:
  PatternMiner(CausalModel &model, PatternMemory &memory);

  // Run all mining algorithms
  void mine_all();

  // Discover option naming conventions (e.g., --no-* inverts behavior)
  std::vector<std::string> discover_option_grammar();

  // Discover verb patterns from help text across commands
  std::vector<std::string> discover_verb_patterns();

  // Discover cross-command domain rules
  std::vector<std::string> discover_domain_rules();

  // Discover common failure patterns
  std::vector<std::string> discover_failure_patterns();

  // Store all discovered patterns into the causal graph
  void store_patterns_in_graph();

  // Get the number of discovered patterns
  int pattern_count() const { return patterns_.size(); }

  // Stats
  struct MinerStats {
    int option_grammar_rules = 0;
    int verb_patterns = 0;
    int domain_rules = 0;
    int failure_patterns = 0;
  };
  const MinerStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;
  MinerStats stats_;
  std::vector<std::string> patterns_;

  // A discovered pattern
  struct DiscoveredPattern {
    std::string id;
    std::string description;
    std::string type; // "grammar", "verb", "domain", "failure"
    double confidence = 0.5;
    std::vector<std::string> evidence; // episode IDs
  };
  std::vector<DiscoveredPattern> discovered_;
};

} // namespace neaigon