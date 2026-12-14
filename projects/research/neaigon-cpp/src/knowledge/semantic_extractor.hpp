#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/documentation_parser.hpp"
#include "knowledge/documentation_source.hpp"
#include <memory>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

struct CommandDoc;

// -------------------------------------------------------------------
// SemanticExtractor — extracts verb-object concepts from help text
// and links them into a concept graph. The SemanticExtractor enables
// the engine to answer "how do I create a file" by finding that both
// mkdir and touch share verb:create and object:file.
// -------------------------------------------------------------------
class SemanticExtractor {
public:
  struct VerbObject {
    std::string verb;
    std::string object;
    double confidence = 0.0;
  };

  struct Pattern {
    std::string regex_str;
    std::string verb;
    std::string object_hint;
  };

  SemanticExtractor();

  // Match against known patterns, then fallback
  VerbObject extract(const std::string &description) const;

  // Extract from a full CommandDoc (description + options)
  std::vector<VerbObject> extract_from_doc(const CommandDoc &doc) const;

  // Learn extractions into the causal graph as concept nodes
  void learn_into_graph(CausalModel &model, const std::string &command,
                        const std::vector<VerbObject> &extractions);

  // Query known verbs and objects
  std::vector<std::string> known_verbs() const;
  std::vector<std::string> known_objects() const;

  // Dynamically add a new extraction pattern
  void add_pattern(const std::string &regex_pattern, const std::string &verb,
                   const std::string &object_hint);

  // Extract from a DocClaim (used by test_knowledge_acquisition)
  VerbObject extract_from_claim(const DocClaim &claim) const;

private:
  std::vector<Pattern> patterns_;
  mutable std::unordered_map<std::string, int> verb_freq_;

  void init_patterns();
  std::string normalize_verb(const std::string &word) const;
  VerbObject match_patterns(const std::string &description) const;
  VerbObject fallback_extract(const std::string &description) const;
};

// -------------------------------------------------------------------
// BehaviouralClusterer — classifies observed tokens so the engine
// predicts what kind of entity a command outputs.
// -------------------------------------------------------------------
class BehaviouralClusterer {
public:
  enum class BehaviourClass {
    UNKNOWN,
    REGULAR_FILE,
    DIRECTORY,
    SYMLINK,
    EXECUTABLE,
    TEXT_FILE,
    BINARY_FILE,
    SOCKET,
    FIFO,
    DEVICE,
    COMPRESSED_FILE,
    SOURCE_CODE,
    CONFIG_FILE,
    LOG_FILE,
    TEMP_FILE,
    URL,
    EMAIL,
    PATH_COMPONENT,
    COMMAND_NAME,
    FLAG_OPTION,
    NUMERIC_VALUE
  };

  struct BehaviouralSignature {
    BehaviourClass primary_class = BehaviourClass::UNKNOWN;
    double confidence = 0.0;
    std::string extension_hint;
    bool is_readable = false;
    bool is_writable = false;
  };

  struct ExtensionMapping {
    std::string ext;
    BehaviourClass cls;
  };

  struct BehaviourRecognition {
    int total = 0;
    int correct = 0;
  };

  BehaviouralClusterer();

  // Classify a file/entity token by extension
  BehaviourClass classify_by_extension(const std::string &token) const;

  // Full probe: examine a token and produce a behavioural signature
  BehaviouralSignature probe_token(const std::string &token);

  // Store the learned token classification in the causal graph
  void learn_token(CausalModel &model, const std::string &token,
                   const BehaviouralSignature &sig,
                   const std::string &source_command);

  // Query accuracy of extension-based classification
  double extension_accuracy() const;

  // Convert behaviour class to causal node type
  static NodeType behaviour_to_node_type(BehaviourClass bc);
  static std::string behaviour_class_string(BehaviourClass bc);

private:
  std::vector<ExtensionMapping> ext_mappings_;
  mutable std::unordered_map<std::string, BehaviouralSignature> cache_;
  mutable std::unordered_map<std::string, BehaviourRecognition>
      accuracy_records_;

  void init_ext_mappings();
};

} // namespace neaigon