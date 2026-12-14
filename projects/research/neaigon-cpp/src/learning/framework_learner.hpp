#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/web_searcher.hpp"
#include "engine/sandbox.hpp"
#include <filesystem>
#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

// Forward declarations (avoid circular includes)
class SandboxManager;
class ErrorAnalyst;

// -------------------------------------------------------------------
// FrameworkRole — what kind of framework/library something is
// -------------------------------------------------------------------
enum class FrameworkRole {
  UNKNOWN,
  WEB_FRAMEWORK,   // Flask, Express, Django, Spring
  ORM,             // SQLAlchemy, Prisma, Hibernate
  TEMPLATE_ENGINE, // Jinja2, EJS, Thymeleaf
  AUTH,            // Passport, Devise, Spring Security
  TESTING,         // pytest, Jest, JUnit
  CLI_TOOL,        // Click, Commander, clap
  DATABASE,        // PostgreSQL driver, SQLite driver
  HTTP_CLIENT,     // requests, axios, reqwest
  ASYNC_RUNTIME,   // asyncio, tokio
  BUILD_SYSTEM,    // setuptools, webpack, cargo
  VALIDATION,      // pydantic, zod, javax.validation
  SERIALIZATION    // json, pickle, serde
};

inline std::string framework_role_name(FrameworkRole r) {
  switch (r) {
  case FrameworkRole::WEB_FRAMEWORK:
    return "web_framework";
  case FrameworkRole::ORM:
    return "orm";
  case FrameworkRole::TEMPLATE_ENGINE:
    return "template_engine";
  case FrameworkRole::AUTH:
    return "auth";
  case FrameworkRole::TESTING:
    return "testing";
  case FrameworkRole::CLI_TOOL:
    return "cli_tool";
  case FrameworkRole::DATABASE:
    return "database";
  case FrameworkRole::HTTP_CLIENT:
    return "http_client";
  case FrameworkRole::ASYNC_RUNTIME:
    return "async_runtime";
  case FrameworkRole::BUILD_SYSTEM:
    return "build_system";
  case FrameworkRole::VALIDATION:
    return "validation";
  case FrameworkRole::SERIALIZATION:
    return "serialization";
  default:
    return "unknown";
  }
}

// -------------------------------------------------------------------
// FrameworkConcept — what neaigon learns about a framework
// -------------------------------------------------------------------
struct FrameworkConcept {
  std::string name;                      // "Flask", "SQLAlchemy"
  FrameworkRole role;                    // what kind of framework
  std::string language;                  // "python", "node", etc.
  std::vector<std::string> dependencies; // "werkzeug", "click"
  std::string install_command;           // "pip install flask"
  std::string
      entry_pattern; // "app = Flask(__name__)" or "const app = express()"
  std::vector<std::string> key_classes;   // ["Flask", "Blueprint"]
  std::vector<std::string> key_functions; // ["route", "run"]
  double confidence = 0.0;
  std::string learned_from_url;
};

// -------------------------------------------------------------------
// FrameworkLearner — teaches neaigon about frameworks.
//
// Bootstraps by searching the web for framework docs, then:
// 1. Identifies framework role (ORM vs web framework etc.)
// 2. Discovers key classes, entry patterns, dependencies
// 3. Generates scaffolding templates for multi-file projects
// 4. Stores framework relationships in the causal graph
// -------------------------------------------------------------------
class FrameworkLearner {
public:
  FrameworkLearner(CausalModel &model, WebSearcher *searcher,
                   SandboxManager *sandbox_mgr, ErrorAnalyst *error_analyst);

  /// Learn about a framework from web docs + sandbox testing.
  FrameworkConcept learn_framework(const std::string &name,
                                   const std::string &language_hint = "");

  /// Bootstrap common framework knowledge (Flask, Express, etc.)
  void bootstrap_common_frameworks();

  /// Detect framework role from its API surface.
  static FrameworkRole detect_role(const std::string &name,
                                   const std::vector<std::string> &api_claims);

  /// Generate a multi-file project scaffold for a framework.
  std::string generate_scaffold(const FrameworkConcept &fw,
                                const std::string &project_name);

  /// Verify scaffold in the appropriate sandbox; record result in causal graph.
  bool verify_scaffold(const FrameworkConcept &fw,
                       const std::string &project_name);

  /// Check if we already know this framework.
  bool is_known(const std::string &name) const;

  /// Store framework concept in causal graph.
  void store_concept(const FrameworkConcept &fw);

private:
  CausalModel &model_;
  WebSearcher *searcher_;
  SandboxManager *sandbox_mgr_;
  ErrorAnalyst *error_analyst_;
  std::unordered_map<std::string, FrameworkConcept> known_;

  /// Map framework names to default languages (bootstrapped)
  static std::unordered_map<std::string, std::string> boot_defaults();
};

} // namespace neaigon