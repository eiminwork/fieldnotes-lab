#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include <future>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// CrossLanguageMapping — maps a concept (e.g., "sort") to equivalent
// functions across all supported languages. When the engine learns
// a function in one language, it generates and tests equivalents.
// -------------------------------------------------------------------
struct CrossLanguageMapping {
  std::string concept_name; // "sort", "reverse", "map", etc.
  std::string description;  // "Sorting a collection"

  // Functions per language: language -> [{name, params, return_type}]
  struct LangFunc {
    std::string language;
    std::string name;            // e.g., "std::sort"
    std::string params;          // e.g., "(first, last)"
    std::string return_type;     // e.g., "void"
    std::string test_call;       // e.g., "sorted([3,1,2])"
    std::string expected_output; // e.g., "[1,2,3]"
    bool verified = false;
    int failed_attempts = 0;
  };
  std::vector<LangFunc> equivalents;
};

// -------------------------------------------------------------------
// CrossLanguageTransfer — when the engine learns a function in one
// language, it automatically:
//   1. Finds the concept (e.g., "sort") via the causal graph
//   2. Looks up equivalent functions via PatternMiner/ChainLearner
//   3. Generates experimental tests in all other languages
//   4. Verifies each through the appropriate sandbox
//   5. Creates a cross_language:concept node with edges to all
//      verified implementations
// -------------------------------------------------------------------
class CrossLanguageTransfer {
public:
  CrossLanguageTransfer(CausalModel &model, PatternMemory &memory,
                        SandboxManager &sandbox);

  // When a function is learned in a language, try to transfer to others
  // Returns: number of new verified equivalents found
  int on_function_learned(const std::string &language,
                          const std::string &function_name,
                          const std::string &params = "",
                          const std::string &return_type = "",
                          const std::string &body_hint = "");

  // Scan the causal graph for learned functions and try to transfer
  int scan_and_transfer();

  // Generate test code for an equivalent in its language
  std::string generate_test(const CrossLanguageMapping::LangFunc &func);

  // Run a test and return whether it passed
  bool verify_equivalent(CrossLanguageMapping::LangFunc &func);

  // Store a cross-language link in the causal graph
  void store_in_graph(const std::string &concept_name,
                      const std::vector<std::string> &verified_languages);

  // Register a known cross-language mapping
  void register_mapping(const CrossLanguageMapping &mapping);

  // Initialize built-in cross-language mappings
  void init_default_mappings();

  // Batch verify all unverified default mappings across all languages in parallel
  void batch_verify_defaults();

  // Get all registered mappings
  const std::vector<CrossLanguageMapping> &mappings() const {
    return mappings_;
  }

  // Stats
  struct TransferStats {
    int total_concepts = 0;
    int verified_equivalents = 0;
    int cross_edges_created = 0;
  };
  const TransferStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  PatternMemory &memory_;
  SandboxManager &sandbox_;
  TransferStats stats_;
  std::vector<CrossLanguageMapping> mappings_;
  std::unordered_map<std::string, size_t> concept_index_;

  // Find a concept name from a function's body hint or name
  std::string infer_concept(const std::string &function_name,
                            const std::string &body_hint);

  // Check if a function is already in the graph
  bool is_in_graph(const std::string &language,
                   const std::string &function_name);

  // Check if a cross-language concept already exists
  bool has_cross_concept(const std::string &concept_name);
};

} // namespace neaigon