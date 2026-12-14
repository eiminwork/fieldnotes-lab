#pragma once

#include "knowledge/causal_graph.hpp"
#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// CommandAliasing — Phase 1 (#3): Discovers command aliases by
// behavioral equivalence testing. Tests if two commands produce
// identical output with the same arguments.
// -------------------------------------------------------------------
class CommandAliasing {
public:
  CommandAliasing(CausalModel &model);

  // Test if two commands are equivalent by running with same args
  // Returns confidence that they are aliases
  struct AliasResult {
    std::string cmd_a;
    std::string cmd_b;
    double output_similarity = 0.0; // 0.0-1.0
    bool is_alias = false;
    std::string evidence;
  };

  // Check a specific pair of commands for aliasing
  AliasResult check_aliases(const std::string &cmd_a, const std::string &cmd_b);

  // Scan all known commands for potential aliases
  std::vector<AliasResult> scan_all();

  // Store alias relationships in the causal graph
  void store_alias(const AliasResult &result);

  // Stats
  struct AliasStats {
    int pairs_checked = 0;
    int aliases_found = 0;
    int stored_in_graph = 0;
  };
  const AliasStats &stats() const { return stats_; }

  // Known alias pairs to test
  static std::vector<std::pair<std::string, std::string>> known_aliases();

private:
  CausalModel &model_;
  AliasStats stats_;

  // Compute simple output similarity
  double compute_similarity(const std::string &out_a,
                            const std::string &out_b) const;
};

} // namespace neaigon