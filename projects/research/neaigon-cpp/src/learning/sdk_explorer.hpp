#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include "types.hpp"
#include <string>
#include <unordered_set>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// SDKExplorer — Phase 2 (#4): Autonomous SDK discovery agent that
// scans filesystem headers, standard libraries, and installed packages
// to discover new functions for the engine to learn.
// -------------------------------------------------------------------
class SDKExplorer {
public:
  SDKExplorer(CausalModel &model, ExperimentQueue &exp_queue);

  // Explore C++ standard library headers
  std::vector<std::string> explore_cpp_stdlib();

  // Explore Python standard library
  std::vector<std::string> explore_python_stdlib();

  // Explore Rust standard library
  std::vector<std::string> explore_rust_stdlib();

  // Explore Node.js global modules
  std::vector<std::string> explore_node_stdlib();

  // Run all explorers
  void explore_all();

  // Get discovered but not-yet-learned functions
  std::vector<std::string> pending_functions() const;

  // Queue an experiment for a discovered function
  // Mark a function as learned (called externally when learn_function succeeds)
  void mark_learned(const std::string &function_name);

  void queue_function_experiment(const std::string &function_name,
                                 const std::string &language);

  // Stats
  struct ExplorerStats {
    int total_functions_discovered = 0;
    int functions_queued = 0;
    int functions_learned = 0;
  };
  const ExplorerStats &stats() const { return stats_; }

private:
  CausalModel &model_;
  ExperimentQueue &exp_queue_;
  ExplorerStats stats_;
  std::vector<std::string> discovered_functions_;
  std::unordered_set<std::string> queued_functions_;
  std::vector<std::string> learned_functions_;

  // Function declaration extracted from headers
  struct FunctionDecl {
    std::string name;
    std::string signature;
    std::string header;
    std::string language;
    int estimated_difficulty = 1;
  };

  std::vector<FunctionDecl> pending_decls_;

  // Only do full filesystem scans once per session
  bool cpp_stdlib_scanned_ = false;

  // Scan a directory for C++ header files
  void scan_cpp_headers(const std::string &path,
                        std::vector<FunctionDecl> &results, int depth = 0);

  // Extract function declarations from a header file
  std::vector<FunctionDecl>
  parse_header_functions(const std::string &header_path);

  // Check if a function is already in the causal graph
  bool is_known_function(const std::string &name) const;
};

} // namespace neaigon