#pragma once

#include <chrono>
#include <nlohmann/json.hpp>
#include <sstream>
#include <string>
#include <vector>

using json = nlohmann::json;

// -------------------------------------------------------------------
// Helper: sanitize a string for JSON serialization.
// Replaces non-UTF-8 bytes with escaped hex sequences to prevent
// nlohmann::json from throwing on binary output (e.g., gzip --stdout).
// -------------------------------------------------------------------
inline std::string sanitize_for_json(const std::string &raw) {
  // Escape every non-ASCII, non-printable byte as \uXXXX.
  // nlohmann/json validates UTF-8 codepoints structurally (rejects
  // overlong sequences, surrogate halves, etc.), so the safest approach
  // is to escape all bytes above 0x7E except valid UTF-8 sequences that
  // pass full structural validation. We keep tab/newline/CR in the
  // 0x00-0x1F range as they are valid in JSON strings.
  std::ostringstream safe;
  for (unsigned char c : raw) {
    if (c == 0x09 || c == 0x0A || c == 0x0D) {
      safe << c;
    } else if (c < 0x20 || c == 0x7F || c >= 0x80) {
      char buf[8];
      snprintf(buf, sizeof(buf), "\\u%04x", c);
      safe << buf;
    } else {
      safe << c;
    }
  }
  return safe.str();
}

// -------------------------------------------------------------------
// Core data structures for the neaigon engine
// -------------------------------------------------------------------

struct Intent {
  std::string type = "action"; // "action", "query", "goal"
  std::string tool = "";
  std::vector<std::string> parameters;
  std::string raw_text;

  json to_json() const {
    return json{{"type", type},
                {"tool", tool},
                {"parameters", parameters},
                {"raw_text", raw_text}};
  }

  static Intent from_json(const json &j) {
    Intent i;
    i.type = j.value("type", "action");
    i.tool = j.value("tool", "");
    i.parameters = j.value("parameters", std::vector<std::string>{});
    i.raw_text = j.value("raw_text", "");
    return i;
  }
};

struct Action {
  std::string command = "";
  std::vector<std::string> args;
  std::string workdir = "/home/USER";
  int timeout_seconds = 30;

  json to_json() const {
    return json{{"command", command},
                {"args", args},
                {"workdir", workdir},
                {"timeout_seconds", timeout_seconds}};
  }

  static Action from_json(const json &j) {
    Action a;
    a.command = j.value("command", "");
    a.args = j.value("args", std::vector<std::string>{});
    a.workdir = j.value("workdir", "/home/USER");
    a.timeout_seconds = j.value("timeout_seconds", 30);
    return a;
  }
};

struct Observation {
  std::string stdout_str;
  std::string stderr_str;
  int exit_code = -1;
  std::vector<std::string> files_changed;

  json to_json() const {
    return json{{"stdout", sanitize_for_json(stdout_str)},
                {"stderr", sanitize_for_json(stderr_str)},
                {"exit_code", exit_code},
                {"files_changed", files_changed}};
  }

  static Observation from_json(const json &j) {
    Observation o;
    o.stdout_str = j.value("stdout", "");
    o.stderr_str = j.value("stderr", "");
    o.exit_code = j.value("exit_code", -1);
    o.files_changed = j.value("files_changed", std::vector<std::string>{});
    return o;
  }
};

struct Prediction {
  std::string command;
  double success_probability = 0.5; // from Beta(alpha, beta)
  double uncertainty = 1.0;         // variance of Beta
  std::string expected_outcome;

  json to_json() const {
    return json{{"command", command},
                {"success_probability", success_probability},
                {"uncertainty", uncertainty},
                {"expected_outcome", expected_outcome}};
  }

  static Prediction from_json(const json &j) {
    Prediction p;
    p.command = j.value("command", "");
    p.success_probability = j.value("success_probability", 0.5);
    p.uncertainty = j.value("uncertainty", 1.0);
    p.expected_outcome = j.value("expected_outcome", "");
    return p;
  }
};

// -------------------------------------------------------------------
// KnowledgeQuery — a structured question to ask the causal graph.
// The engine walks the graph to find actions that satisfy the goal
// and target, returning evidence from past observations.
// -------------------------------------------------------------------
struct KnowledgeQuery {
  std::string goal;   // e.g., "create", "list", "delete", "read"
  std::string target; // e.g., "directory", "file", "process"
  std::string domain; // e.g., "filesystem", "network", "python"

  json to_json() const {
    return json{{"goal", goal}, {"target", target}, {"domain", domain}};
  }

  static KnowledgeQuery from_json(const json &j) {
    KnowledgeQuery q;
    q.goal = j.value("goal", "");
    q.target = j.value("target", "");
    q.domain = j.value("domain", "");
    return q;
  }
};

// -------------------------------------------------------------------
// KnowledgeAnswer — the result of querying the causal graph.
// Contains the best-matching command, a confidence score, and
// a list of evidence strings that explain why this answer is correct.
// -------------------------------------------------------------------
struct KnowledgeAnswer {
  std::string command;     // e.g., "mkdir"
  double confidence = 0.0; // 0.0 - 1.0
  std::vector<std::string>
      evidence; // e.g., "mkdir --help says 'Create the DIRECTORY(ies)'"
  std::string explanation; // e.g., "Use mkdir <dirname> to create a directory"
  bool found = false;      // true if a matching command was found

  json to_json() const {
    return json{{"command", command},
                {"confidence", confidence},
                {"evidence", evidence},
                {"explanation", explanation},
                {"found", found}};
  }

  static KnowledgeAnswer from_json(const json &j) {
    KnowledgeAnswer a;
    a.command = j.value("command", "");
    a.confidence = j.value("confidence", 0.0);
    a.evidence = j.value("evidence", std::vector<std::string>{});
    a.explanation = j.value("explanation", "");
    a.found = j.value("found", false);
    return a;
  }
};

struct Episode {
  int64_t id = 0;
  std::string timestamp;
  Intent intent;
  Action action;
  Prediction prediction;
  Observation observation;
  std::string context;
  std::string learning_delta;

  json to_json() const {
    return json{{"id", id},
                {"timestamp", timestamp},
                {"intent", intent.to_json()},
                {"action", action.to_json()},
                {"prediction", prediction.to_json()},
                {"observation", observation.to_json()},
                {"context", context},
                {"learning_delta", learning_delta}};
  }

  static Episode from_json(const json &j) {
    Episode e;
    e.id = j.value("id", 0);
    e.timestamp = j.value("timestamp", "");
    e.intent = Intent::from_json(j.at("intent"));
    e.action = Action::from_json(j.at("action"));
    e.prediction = Prediction::from_json(j.value("prediction", json::object()));
    e.observation = Observation::from_json(j.at("observation"));
    e.context = j.value("context", "");
    e.learning_delta = j.value("learning_delta", "");
    return e;
  }
};