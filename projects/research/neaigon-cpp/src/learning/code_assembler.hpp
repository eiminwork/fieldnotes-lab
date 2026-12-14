#pragma once

#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/property_test.hpp"
#include <functional>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// CodeSpec — structured specification parsed from natural language
// (LLM only translates NL to CodeSpec — never generates code)
// -------------------------------------------------------------------
struct CodeSpec {
  std::string language;    // "python", "cpp", "rust", "node", "java"
  std::string return_type; // e.g., "int", "string", "void"
  std::string name;        // function/class/method name
  std::vector<std::pair<std::string, std::string>> params; // [(type, name)]
  std::string body_hint; // natural language description of what code should do
  std::string raw_text;  // original user input

  json to_json() const {
    json p = json::array();
    for (const auto &[type, name] : params)
      p.push_back({{"type", type}, {"name", name}});
    return json{{"language", language},   {"return_type", return_type},
                {"name", name},           {"params", p},
                {"body_hint", body_hint}, {"raw_text", raw_text}};
  }
  static CodeSpec from_json(const json &j) {
    CodeSpec s;
    s.language = j.value("language", "");
    s.return_type = j.value("return_type", "");
    s.name = j.value("name", "");
    s.body_hint = j.value("body_hint", "");
    s.raw_text = j.value("raw_text", "");
    if (j.contains("params") && j["params"].is_array())
      for (const auto &p : j["params"])
        s.params.emplace_back(p.value("type", ""), p.value("name", ""));
    return s;
  }
};

// -------------------------------------------------------------------
// CodePattern — a reusable code snippet learned from the causal graph
// -------------------------------------------------------------------
struct CodePattern {
  std::string operation;   // "add", "reverse", "sort", "split", "connect_db"
  std::string language;    // "python", "cpp", "rust", "node", "java"
  int operand_count = 1;   // 1 (unary), 2 (binary), etc.
  std::string code;        // actual code snippet with {0}, {1} placeholders
  double confidence = 1.0; // from causal graph edge probability
  std::string source_edge; // which edge this pattern came from
};

// -------------------------------------------------------------------
// FileSpec — a single file in a multi-file project
// -------------------------------------------------------------------
struct FileSpec {
  std::string path;                 // "src/main.py", "src/models.py"
  CodeSpec code;                    // code spec for this file
  std::vector<std::string> imports; // modules/functions needed from other files
  std::vector<std::string> exports; // functions/types this file exposes
};

// -------------------------------------------------------------------
// ProjectSpec — a multi-file project specification
// -------------------------------------------------------------------
struct ProjectSpec {
  std::string language;
  std::string build_system; // "pip", "cargo", "npm", "cmake", "maven"
  std::vector<FileSpec> files;
  std::vector<std::string>
      package_dependencies;              // "flask", "sqlite3", "actix-web"
  std::vector<std::string> verify_steps; // build + test commands
};

// -------------------------------------------------------------------
// CodeVerificationResult — result of compiling and testing
// -------------------------------------------------------------------
struct CodeVerificationResult {
  bool compiled = false;
  bool tests_passed = false;
  std::string compile_output;
  std::string test_output;
  std::string generated_source;
  std::string file_path;
  double confidence = 0.0;
};

// -------------------------------------------------------------------
// ProjectVerificationResult — multi-file build result
// -------------------------------------------------------------------
struct ProjectVerificationResult {
  bool build_succeeded = false;
  bool all_tests_passed = false;
  std::vector<CodeVerificationResult> file_results;
  std::string build_output;
  std::vector<std::string> generated_files;
  double overall_confidence = 0.0;
};

// -------------------------------------------------------------------
// CodeTemplate — (kept for backward compatibility, but body is now
//                generated from graph patterns, not templates)
// -------------------------------------------------------------------
struct CodeTemplate {
  std::string language;
  std::string pattern_name;
  std::string description;
  std::function<std::string(const CodeSpec &)> generator;
  std::string file_extension;
  std::function<std::string(const std::string &)> class_namer;
};

// ===================================================================
// CodeAssembler — graph-driven code synthesis engine
// ===================================================================
class CodeAssembler {
public:
  explicit CodeAssembler(SandboxManager &sandbox);
  void set_model(CausalModel *model) { model_ = model; }
  void set_memory(PatternMemory *memory) { memory_ = memory; }

  // ----- Specification parsing (LLM translates NL → CodeSpec) -----
  CodeSpec parse_spec(const std::string &user_text);

  // ----- Graph-Driven Code Generation -----
  // Walk causal graph for matching code patterns, chain them, produce real body
  std::string generate_from_graph(const CodeSpec &spec);

  // Main entry: generate skeleton + fill body from graph patterns
  std::string generate(const CodeSpec &spec);

  // ----- Single-file verification -----
  CodeVerificationResult assemble_and_verify(const CodeSpec &spec);
  CodeVerificationResult generate_from_text(const std::string &user_text);

  // ----- Multi-file project assembly -----
  ProjectSpec parse_project_spec(const std::string &user_text);
  ProjectVerificationResult assemble_project(const ProjectSpec &proj);

  // ----- Pattern store (populated from causal graph) -----
  void load_patterns_from_graph();
  void add_pattern(const CodePattern &p);
  const std::vector<CodePattern> &patterns() const { return patterns_; }

  // ----- Framework learning -----
  // Learn framework APIs (Flask, SQLite, Actix, etc.) by running
  // pip/npm/cargo to install, then introspecting modules
  void learn_framework(const std::string &language,
                       const std::string &framework);
  bool is_framework_learned(const std::string &lang,
                            const std::string &fw) const;

  // ----- Self-improvement callback -----
  // Called when code generation succeeds but verification fails
  using ImprovementCallback = std::function<std::string(const CodeSpec &spec,
                                                         const std::string &generated_source)>;
  void set_improvement_callback(ImprovementCallback cb) { improvement_cb_ = std::move(cb); }

  // ----- Utilities -----
  void register_templates(); // skeleton templates (structure only, no body)
  std::vector<std::string> list_templates() const;
  void store_in_graph(CausalModel &model, PatternMemory &memory,
                      const CodeSpec &spec,
                      const CodeVerificationResult &result);
  bool supports_language(const std::string &lang) const;
  PropertyTestResult run_property_tests(const CodeSpec &spec,
                                        const std::string &generated_source,
                                        int num_random_inputs = 100);
  static std::string sanitize_name(const std::string &name, bool pascal_case);

private:
  // ----- Internal: graph pattern extraction -----
  std::string
  generate_body_from_graph(const std::string &language,
                           const std::string &operation,
                           const std::vector<std::string> &operand_names);
  std::vector<CodePattern> find_patterns(const std::string &operation,
                                         const std::string &language);
  // Parse body_hint into operation list
  std::vector<std::string> parse_operations(const std::string &body_hint);

  // ----- Internal: skeleton generation -----
  std::string generate_skeleton(const CodeSpec &spec);
  const CodeTemplate *find_template(const CodeSpec &spec) const;

  // ----- Internal: operation semantics -----
  static std::vector<std::string> tokenize_operations(const std::string &hint);
  static std::string map_operation(const std::string &verb,
                                   const std::string &language);

  // ----- Template helpers -----
  static std::string default_class_name(const std::string &func_name);
  static std::string infer_return_type(const std::string &body_hint);
  static std::vector<std::pair<std::string, std::string>>
  infer_params(const std::string &body_hint, const std::string &language);
  static std::string default_return_value(const std::string &type);
  static std::string default_return_value_rs(const std::string &type);
  static std::string default_test_arg(const std::string &type);
  static std::string default_test_arg_py(const std::string &type);
  static std::string default_test_arg_rs(const std::string &type);
  static std::string default_test_arg_js(const std::string &type);

  SandboxManager &sandbox_;
  CausalModel *model_ = nullptr;
  PatternMemory *memory_ = nullptr;

  ImprovementCallback improvement_cb_;

  std::unordered_map<std::string, std::vector<CodeTemplate>> templates_;
  std::vector<CodePattern> patterns_;
  std::vector<std::pair<std::string, std::string>>
      learned_frameworks_; // (lang, fw)
};

} // namespace neaigon