#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/documentation_parser.hpp"
#include "knowledge/documentation_source.hpp"
#include "knowledge/experiment_queue.hpp"
#include "knowledge/pattern_memory.hpp"
#include "knowledge/semantic_extractor.hpp"
#include <memory>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// KnowledgeAcquisitionManager — central orchestrator for Layer 3
// (Knowledge Acquisition). Coordinates all documentation source types,
// semantic extraction, behavioural clustering, cross-command pattern
// learning, and auto-retry value inference.
// -------------------------------------------------------------------
class KnowledgeAcquisitionManager {
public:
  KnowledgeAcquisitionManager(CausalModel &model, PatternMemory &memory,
                              ExperimentQueue &exp_queue);

  // --- Main Entry Points ---
  size_t process_documentation(const std::string &name,
                               const std::string &content,
                               const std::string &format_hint = "");
  size_t process_help(const std::string &command, const std::string &help_text);
  size_t process_man(const std::string &command, const std::string &man_text);
  void process_claim(const DocClaim &claim);

  // --- Semantic Extraction ---
  SemanticExtractor &semantic_extractor() { return semantic_extractor_; }

  // --- Behavioural Clustering ---
  BehaviouralClusterer &clusterer() { return clusterer_; }

  // --- Documentation Source Management ---
  DocumentationParser &doc_parser() { return doc_parser_; }

  // --- Cross-Command Pattern Learning ---
  void learn_cross_command_patterns();
  std::vector<std::pair<std::string, int>> verb_frequencies() const;
  std::vector<std::string> commands_for_verb(const std::string &verb) const;
  std::vector<std::string> commands_for_object(const std::string &obj) const;

  // --- Auto-Retry Value Inference ---
  struct InferredValue {
    std::string value;
    std::string type; // "file", "directory", "numeric", "string", "flag"
    double confidence = 0.5;
    std::string reasoning;
  };
  InferredValue infer_parameter_value(const std::string &arg_name,
                                      const std::string &command = "") const;
  void learn_parameter_value(const std::string &arg_name,
                             const std::string &command,
                             const std::string &value, bool success);

  // --- Stats & Reporting ---
  struct AcquisitionStats {
    size_t total_sources_processed = 0;
    size_t total_claims_extracted = 0;
    size_t total_claims_verified = 0;
    size_t total_semantic_concepts = 0;
    size_t total_tokens_classified = 0;
    size_t total_cross_patterns = 0;
    size_t total_inferred_params = 0;
  };
  AcquisitionStats get_stats() const;
  void print_stats() const;

private:
  CausalModel &model_;
  PatternMemory &memory_;
  ExperimentQueue &exp_queue_;

  DocumentationParser doc_parser_;
  SemanticExtractor semantic_extractor_;
  BehaviouralClusterer clusterer_;
  FormatDetector format_detector_;

  mutable AcquisitionStats stats_;

  std::unordered_map<std::string, std::vector<std::string>> verb_to_commands_;
  std::unordered_map<std::string, std::vector<std::string>> object_to_commands_;

  struct ParamRecord {
    std::string value;
    int successes = 0;
    int failures = 0;
    double confidence() const {
      double total = successes + failures;
      if (total == 0)
        return 0.5;
      return static_cast<double>(successes) / total;
    }
  };
  std::unordered_map<std::string, std::vector<ParamRecord>> param_records_;

  std::string param_key(const std::string &arg_name,
                        const std::string &command) const;
  void process_source(DocumentationSource &source);
  void queue_claim_verification(const DocClaim &claim);
  void update_cross_patterns(
      const std::string &command,
      const std::vector<SemanticExtractor::VerbObject> &extractions);
};

} // namespace neaigon