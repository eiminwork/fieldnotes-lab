#include "learning/framework_learner.hpp"
#include "engine/sandbox.hpp"
#include "learning/error_analyst.hpp"
#include <algorithm>
#include <cctype>
#include <filesystem>
#include <fstream>
#include <spdlog/spdlog.h>
#include <sstream>

namespace fs = std::filesystem;
namespace neaigon {

FrameworkLearner::FrameworkLearner(CausalModel &model, WebSearcher *searcher,
                                   SandboxManager *sandbox_mgr,
                                   ErrorAnalyst *error_analyst)
    : model_(model), searcher_(searcher), sandbox_mgr_(sandbox_mgr),
      error_analyst_(error_analyst) {}

// ===================================================================
// Bootstrap defaults
// ===================================================================
std::unordered_map<std::string, std::string> FrameworkLearner::boot_defaults() {
  return {
      {"flask", "python"},      {"django", "python"},   {"fastapi", "python"},
      {"sqlalchemy", "python"}, {"pydantic", "python"}, {"pytest", "python"},
      {"express", "node"},      {"prisma", "node"},     {"next.js", "node"},
      {"react", "node"},        {"spring", "java"},     {"hibernate", "java"},
      {"actix-web", "rust"},    {"rocket", "rust"},     {"diesel", "rust"},
      {"serde", "rust"},        {"gin", "go"},          {"gorm", "go"},
      {"rails", "ruby"},        {"laravel", "php"},
  };
}

// ===================================================================
// Role detection from API surface
// ===================================================================
FrameworkRole
FrameworkLearner::detect_role(const std::string &name,
                              const std::vector<std::string> &api_claims) {
  std::string lower = name;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Check name-based patterns first
  if (lower.find("flask") != std::string::npos ||
      lower.find("django") != std::string::npos ||
      lower.find("fastapi") != std::string::npos ||
      lower.find("express") != std::string::npos ||
      lower.find("spring") != std::string::npos ||
      lower.find("actix") != std::string::npos ||
      lower.find("rocket") != std::string::npos ||
      lower.find("rails") != std::string::npos ||
      lower.find("laravel") != std::string::npos ||
      lower.find("gin") != std::string::npos)
    return FrameworkRole::WEB_FRAMEWORK;

  if (lower.find("sqlalchemy") != std::string::npos ||
      lower.find("prisma") != std::string::npos ||
      lower.find("hibernate") != std::string::npos ||
      lower.find("diesel") != std::string::npos ||
      lower.find("gorm") != std::string::npos ||
      lower.find("eloquent") != std::string::npos)
    return FrameworkRole::ORM;

  if (lower.find("jinja") != std::string::npos ||
      lower.find("ejs") != std::string::npos ||
      lower.find("thymeleaf") != std::string::npos ||
      lower.find("handlebars") != std::string::npos)
    return FrameworkRole::TEMPLATE_ENGINE;

  if (lower.find("passport") != std::string::npos ||
      lower.find("bcrypt") != std::string::npos ||
      lower.find("jwt") != std::string::npos ||
      lower.find("oauth") != std::string::npos)
    return FrameworkRole::AUTH;

  if (lower.find("pytest") != std::string::npos ||
      lower.find("jest") != std::string::npos ||
      lower.find("junit") != std::string::npos ||
      lower.find("mocha") != std::string::npos)
    return FrameworkRole::TESTING;

  if (lower.find("click") != std::string::npos ||
      lower.find("commander") != std::string::npos ||
      lower.find("clap") != std::string::npos)
    return FrameworkRole::CLI_TOOL;

  if (lower.find("requests") != std::string::npos ||
      lower.find("axios") != std::string::npos ||
      lower.find("reqwest") != std::string::npos)
    return FrameworkRole::HTTP_CLIENT;

  if (lower.find("asyncio") != std::string::npos ||
      lower.find("tokio") != std::string::npos)
    return FrameworkRole::ASYNC_RUNTIME;

  if (lower.find("pydantic") != std::string::npos ||
      lower.find("zod") != std::string::npos ||
      lower.find("marshmallow") != std::string::npos)
    return FrameworkRole::VALIDATION;

  if (lower.find("serde") != std::string::npos ||
      lower.find("pickle") != std::string::npos ||
      lower.find("json") != std::string::npos)
    return FrameworkRole::SERIALIZATION;

  // Check API claims for role hints
  for (const auto &claim : api_claims) {
    std::string cl = claim;
    std::transform(cl.begin(), cl.end(), cl.begin(), ::tolower);
    if (cl.find("route") != std::string::npos ||
        cl.find("http") != std::string::npos ||
        cl.find("middleware") != std::string::npos ||
        cl.find("request") != std::string::npos)
      return FrameworkRole::WEB_FRAMEWORK;
    if (cl.find("model") != std::string::npos ||
        cl.find("query") != std::string::npos ||
        cl.find("migration") != std::string::npos)
      return FrameworkRole::ORM;
    if (cl.find("template") != std::string::npos ||
        cl.find("render") != std::string::npos)
      return FrameworkRole::TEMPLATE_ENGINE;
    if (cl.find("password") != std::string::npos ||
        cl.find("authenticate") != std::string::npos ||
        cl.find("login") != std::string::npos)
      return FrameworkRole::AUTH;
    if (cl.find("test") != std::string::npos ||
        cl.find("assert") != std::string::npos ||
        cl.find("mock") != std::string::npos)
      return FrameworkRole::TESTING;
  }

  return FrameworkRole::UNKNOWN;
}

// ===================================================================
// Learn framework
// ===================================================================
FrameworkConcept
FrameworkLearner::learn_framework(const std::string &name,
                                  const std::string &language_hint) {
  FrameworkConcept fw;
  fw.name = name;

  // Determine language
  auto defaults = boot_defaults();
  std::string lower_name = name;
  std::transform(lower_name.begin(), lower_name.end(), lower_name.begin(),
                 ::tolower);

  auto lang_it = defaults.find(lower_name);
  if (lang_it != defaults.end())
    fw.language = lang_it->second;
  else if (!language_hint.empty())
    fw.language = language_hint;
  else
    fw.language = "python";

  // Detect role
  fw.role = detect_role(name, {});

  // Determine install command
  if (fw.language == "python")
    fw.install_command = "pip install " + lower_name;
  else if (fw.language == "node")
    fw.install_command = "npm install " + lower_name;
  else if (fw.language == "rust")
    fw.install_command = "cargo add " + lower_name;
  else if (fw.language == "java")
    fw.install_command = "maven/gradle: " + lower_name;

  // Set entry patterns by framework type
  if (fw.role == FrameworkRole::WEB_FRAMEWORK) {
    if (lower_name == "flask")
      fw.entry_pattern = "app = Flask(__name__)\n@app.route('/')\ndef "
                         "hello():\n    return 'Hello'";
    else if (lower_name == "express")
      fw.entry_pattern = "const app = express()\napp.get('/', (req, res) => "
                         "res.send('Hello'))";
    else if (lower_name == "fastapi")
      fw.entry_pattern = "app = FastAPI()\n@app.get('/')\ndef root():\n    "
                         "return {'msg':'hi'}";
    else if (lower_name == "spring")
      fw.entry_pattern = "@SpringBootApplication\npublic class App { public "
                         "static void main(String[] args) { ... } }";
    else
      fw.entry_pattern = fw.name + " application entry point";
  }

  // Try web search for more details
  if (searcher_) {
    std::string query = fw.name + " " + fw.language + " getting started";
    auto results = searcher_->search(query, 3);
    if (!results.empty()) {
      fw.learned_from_url = results[0].url;
      fw.confidence = 0.7;
    }
  }

  // Cache it
  known_[lower_name] = fw;

  spdlog::info("FrameworkLearner: learned '{}' as {} (lang={})", fw.name,
               framework_role_name(fw.role), fw.language);

  return fw;
}

void FrameworkLearner::bootstrap_common_frameworks() {
  static const std::vector<std::pair<std::string, std::string>> common = {
      {"flask", "python"},    {"fastapi", "python"}, {"sqlalchemy", "python"},
      {"pydantic", "python"}, {"express", "node"},   {"prisma", "node"},
      {"spring", "java"},     {"hibernate", "java"}, {"actix-web", "rust"},
      {"diesel", "rust"},
  };

  for (const auto &[name, lang] : common) {
    if (!is_known(name)) {
      learn_framework(name, lang);
    }
  }

  spdlog::info("FrameworkLearner: bootstrapped {} frameworks", known_.size());
}

bool FrameworkLearner::is_known(const std::string &name) const {
  std::string lower = name;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  return known_.count(lower) > 0;
}

void FrameworkLearner::store_concept(const FrameworkConcept &fw) {
  std::string node_id = "framework:" + fw.language + ":" + fw.name;

  if (!model_.has_node(node_id)) {
    model_.add_node(node_id, NodeType::ABSTRACT,
                    "Framework: " + fw.name + " (" + fw.language + ")", true,
                    false);
  }

  // Store role
  std::string role_id = "role:" + framework_role_name(fw.role);
  if (!model_.has_node(role_id)) {
    model_.add_node(role_id, NodeType::CONCEPT,
                    "Role: " + framework_role_name(fw.role), false, false);
  }
  model_.add_edge(node_id, role_id, "is_a", ProvenanceType::DOCUMENTATION);

  // Store dependencies
  for (const auto &dep : fw.dependencies) {
    std::string dep_id = "dependency:" + dep;
    if (!model_.has_node(dep_id)) {
      model_.add_node(dep_id, NodeType::ABSTRACT, "Depends on: " + dep, false,
                      false);
    }
    model_.add_edge(node_id, dep_id, "depends_on", ProvenanceType::DOCUMENTATION);
  }

  // Store key classes
  for (const auto &cls : fw.key_classes) {
    std::string cls_id = "class:" + fw.name + ":" + cls;
    if (!model_.has_node(cls_id)) {
      model_.add_node(cls_id, NodeType::ABSTRACT, "Class: " + cls, false,
                      false);
    }
    model_.add_edge(node_id, cls_id, "provides_class", ProvenanceType::DOCUMENTATION);
  }

  spdlog::info("FrameworkLearner: stored '{}' in causal graph (role={})",
               fw.name, framework_role_name(fw.role));
}

std::string
FrameworkLearner::generate_scaffold(const FrameworkConcept &fw,
                                    const std::string &project_name) {
  std::ostringstream s;

  if (fw.language == "python" && fw.role == FrameworkRole::WEB_FRAMEWORK) {
    s << "# " << project_name << " — " << fw.name << " application\n\n";
    s << "from " << fw.name << " import ";

    if (fw.name == "flask" || fw.name == "Flask")
      s << "Flask, jsonify, request\n\n";
    else if (fw.name == "fastapi" || fw.name == "FastAPI")
      s << "FastAPI, HTTPException\n\n";
    else
      s << "*\n\n";

    s << "app = ";
    if (fw.name == "flask" || fw.name == "Flask")
      s << "Flask(__name__)\n\n";
    else if (fw.name == "fastapi" || fw.name == "FastAPI")
      s << "FastAPI()\n\n";
    else
      s << fw.name << "()\n\n";

    s << "@app.route('/')\n" << "def home():\n";
    s << "    return {'status': 'ok', 'app': '" << project_name << "'}\n\n";

    s << "@app.route('/health')\n" << "def health():\n";
    s << "    return {'healthy': True}\n\n";

    s << "if __name__ == '__main__':\n";
    s << "    app.run(host='0.0.0.0', port=8000, debug=True)\n";
  } else if (fw.language == "node" && fw.role == FrameworkRole::WEB_FRAMEWORK) {
    s << "// " << project_name << " — " << fw.name << " application\n\n";
    s << "const express = require('express');\n";
    s << "const app = express();\n\n";
    s << "app.use(express.json());\n\n";
    s << "app.get('/', (req, res) => {\n";
    s << "    res.json({ status: 'ok', app: '" << project_name << "' });\n";
    s << "});\n\n";
    s << "app.get('/health', (req, res) => {\n";
    s << "    res.json({ healthy: true });\n";
    s << "});\n\n";
    s << "const port = process.env.PORT || 3000;\n";
    s << "app.listen(port, () => console.log('Listening on', port));\n";
  } else if (fw.language == "python" && fw.role == FrameworkRole::ORM) {
    s << "# " << project_name << " — " << fw.name << " models\n\n";
    s << "from " << fw.name
      << " import create_engine, Column, Integer, "
         "String, DateTime\n";
    s << "from " << fw.name << ".orm import declarative_base, sessionmaker\n";
    s << "import datetime\n\n";
    s << "Base = declarative_base()\n\n";
    s << "class User(Base):\n";
    s << "    __tablename__ = 'users'\n";
    s << "    id = Column(Integer, primary_key=True)\n";
    s << "    email = Column(String, unique=True, nullable=False)\n";
    s << "    created_at = Column(DateTime, "
         "default=datetime.datetime.utcnow)\n\n";
    s << "engine = create_engine('sqlite:///" << project_name << ".db')\n";
    s << "Base.metadata.create_all(engine)\n";
    s << "Session = sessionmaker(bind=engine)\n";
  } else {
    s << "# " << project_name << " — " << fw.name << " scaffold\n";
    s << "# Framework: " << fw.name << " (" << fw.language << ")\n";
    s << "# Role: " << framework_role_name(fw.role) << "\n";
    s << "# Install: " << fw.install_command << "\n";
  }

  return s.str();
}

// ===================================================================
// Step 4: Verify scaffold in sandbox and record result in causal graph
// ===================================================================
bool FrameworkLearner::verify_scaffold(const FrameworkConcept &fw,
                                       const std::string &project_name) {
  std::string scaffold = generate_scaffold(fw, project_name);

  fs::path temp_dir = fs::temp_directory_path() /
                      ("neaigon_scaffold_" + fw.language + "_" + fw.name);
  fs::create_directories(temp_dir);

  std::string filename;
  if (fw.language == "python")
    filename = "app.py";
  else if (fw.language == "node")
    filename = "app.js";
  else if (fw.language == "rust")
    filename = "main.rs";
  else
    filename = "main.txt";

  fs::path scaffold_path = temp_dir / filename;
  {
    std::ofstream of(scaffold_path);
    of << scaffold;
  }

  Action action;
  action.timeout_seconds = 30;
  Observation obs;

  if (sandbox_mgr_) {
    Sandbox *sandbox = sandbox_mgr_->sandbox_for_language(fw.language);
    if (sandbox) {
      action.command = scaffold;
      obs = sandbox->execute(action);
    } else {
      action.command = "echo";
      action.args = {"no sandbox for language: " + fw.language};
      obs = sandbox_mgr_->execute(action);
      obs.exit_code = -1;
    }
  } else {
    action.command = "echo";
    action.args = {"no sandbox manager"};
    obs.exit_code = -1;
    obs.stderr_str = "SandboxManager not available";
  }

  std::string node_id = "framework:" + fw.language + ":" + fw.name;
  std::string result_node_id = node_id + ":scaffold_verified";

  if (!model_.has_node(result_node_id)) {
    model_.add_node(result_node_id, NodeType::ABSTRACT,
                    fw.name + " scaffold verification", true, false);
  }

  bool success = (obs.exit_code == 0);
  std::string relation = success ? "scaffold_verified" : "scaffold_refuted";

  model_.add_edge(node_id, result_node_id, relation, ProvenanceType::SANDBOX);
  auto *edge = model_.get_edge(node_id, result_node_id);
  if (edge) {
    if (success) {
      edge->promote(ProvenanceType::SANDBOX);
    } else {
      edge->refute();
    }
    edge->mechanism =
        success ? "Scaffold compiled/ran successfully in sandbox"
                : "Scaffold failed in sandbox: " +
                      obs.stderr_str.substr(0, std::min(size_t(300), obs.stderr_str.size()));
  }

  if (!success && error_analyst_) {
    auto analysis =
        error_analyst_->analyze("scaffold_" + fw.language, scaffold, obs);
    if (!analysis.fix_suggestion.empty()) {
      std::string fix_node_id = node_id + ":fix_suggestion";
      if (!model_.has_node(fix_node_id)) {
        model_.add_node(fix_node_id, NodeType::ABSTRACT,
                        "Fix suggestion for " + fw.name, false, false);
      }
      model_.add_edge(node_id, fix_node_id, "has_fix", ProvenanceType::SANDBOX);
      auto *fix_edge = model_.get_edge(node_id, fix_node_id);
      if (fix_edge) {
        fix_edge->mechanism = analysis.fix_suggestion;
        fix_edge->promote(ProvenanceType::SANDBOX);
      }
    }
  }

  fs::remove_all(temp_dir);

  spdlog::info("FrameworkLearner: scaffold verification for '{}' → {}",
               fw.name, success ? "VERIFIED" : "REFUTED");
  return success;
}

} // namespace neaigon
