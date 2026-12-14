#include "ambiguity_handler.hpp"
#include <algorithm>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

AmbiguityHandler::AmbiguityHandler(CausalModel &model, PatternMemory &memory)
    : model_(model), memory_(memory) {
  init_patterns();
}

void AmbiguityHandler::init_patterns() {
  patterns_ = {
      {"build",
       "What kind of project do you want to build?",
       {"web app", "CLI tool", "API service", "library", "script"},
       "project_type"},
      {"create",
       "What would you like to create?",
       {"file", "directory", "project", "function", "class"},
       "creation_type"},
      {"install",
       "Which package manager should I use?",
       {"apt", "pip", "npm", "cargo", "go install"},
       "package_manager"},
      {"web",
       "Which web framework do you prefer?",
       {"Express (Node)", "Flask (Python)", "Actix (Rust)", "Spring (Java)",
        "none"},
       "framework"},
      {"database",
       "Which database engine should I use?",
       {"SQLite", "PostgreSQL", "MySQL", "MongoDB", "Redis"},
       "database"},
      {"api",
       "What type of API do you want to build?",
       {"REST", "GraphQL", "gRPC", "WebSocket"},
       "api_type"},
      {"test",
       "Which testing framework should I use?",
       {"pytest", "Jest", "Google Test", "cargo test", "JUnit"},
       "test_framework"},
      {"deploy",
       "Where do you want to deploy?",
       {"local", "Docker", "Kubernetes", "cloud VM"},
       "deploy_target"},
      {"language",
       "Which programming language?",
       {"Python", "JavaScript", "Rust", "C++", "Java", "Go"},
       "language"},
      {"write",
       "What kind of code do you want to write?",
       {"function", "class", "script", "module", "CLI command"},
       "code_type"},
      {"function",
       "What should the function return?",
       {"String", "int", "boolean", "void", "List"},
       "return_type"},
  };

  spdlog::info("AmbiguityHandler: initialized with {} patterns",
               patterns_.size());
}

AmbiguityHandler::AmbiguityResult
AmbiguityHandler::check(const std::string &user_input) {
  AmbiguityResult result;
  std::string lower = user_input;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Check each known ambiguity pattern
  for (const auto &pattern : patterns_) {
    if (lower.find(pattern.keyword) != std::string::npos) {
      // Check if the input already answers this pattern
      bool already_specified = false;
      for (const auto &option : pattern.common_options) {
        std::string opt_lower = option;
        std::transform(opt_lower.begin(), opt_lower.end(), opt_lower.begin(),
                       ::tolower);
        if (lower.find(opt_lower) != std::string::npos) {
          already_specified = true;
          break;
        }
      }
      // Also check causal graph for relevant knowledge
      if (!already_specified) {
        auto edges = model_.get_edges("concept:" + pattern.keyword);
        if (edges && !edges->empty()) {
          already_specified = true;
        }
      }
      if (!already_specified) {
        result.questions.push_back(pattern.question);
        result.options.push_back(pattern.common_options);
        result.is_ambiguous = true;
      }
    }
  }

  // Check if similar past requests had clarifications
  auto similar = query_similar_requests(user_input);
  if (!similar.empty() && result.questions.empty()) {
    // Past context exists, but still check for unresolved ambiguity
    result.ambiguity_score = 0.2; // Low ambiguity if we've seen this before
  }

  // Calculate overall ambiguity score
  if (result.is_ambiguous) {
    result.ambiguity_score = std::min(1.0, result.questions.size() * 0.25);
  }

  if (result.is_ambiguous) {
    spdlog::info("AmbiguityHandler: '{}' has {} ambiguity questions",
                 user_input, result.questions.size());
  }

  return result;
}

AmbiguityHandler::AmbiguityResult
AmbiguityHandler::check_intent(const Intent &intent) {
  std::string combined =
      intent.raw_text.empty() ? intent.tool : intent.raw_text;
  for (const auto &p : intent.parameters) {
    combined += " " + p;
  }
  return check(combined);
}

std::string AmbiguityHandler::resolve(const std::string &original_input,
                                      const std::vector<std::string> &answers) {
  std::string refined = original_input;
  for (const auto &answer : answers) {
    refined += " (" + answer + ")";
  }

  Episode episode;
  Intent intent;
  intent.type = "ambiguity_resolution";
  intent.tool = "clarify";
  intent.raw_text = original_input;
  intent.parameters = answers;
  episode.intent = intent;
  episode.context = "ambiguity_resolution";
  episode.learning_delta = "resolved:" + original_input;
  memory_.store(episode);

  spdlog::info("AmbiguityHandler: resolved '{}' -> '{}'", original_input,
               refined);
  return refined;
}

std::string AmbiguityHandler::resolve(const std::string &original_input,
                                      const std::vector<std::string> &answers,
                                      const std::deque<Intent> &history) {
  std::string refined = original_input;

  if (!history.empty()) {
    const Intent &last = history.back();
    bool has_pronoun = false;
    std::string lower = original_input;
    std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

    for (const auto &pronoun : {"it", "that", "this", "they", "them"}) {
      if (lower.find(pronoun) != std::string::npos) {
        has_pronoun = true;
        break;
      }
    }

    if (has_pronoun && !last.tool.empty()) {
      size_t pos = lower.find_first_of("it that this they them");
      if (pos != std::string::npos) {
        refined = original_input.substr(0, pos) + last.tool + " " +
                  original_input.substr(pos);
      }
    }
  }

  for (const auto &answer : answers) {
    refined += " (" + answer + ")";
  }

  Episode episode;
  Intent intent;
  intent.type = "ambiguity_resolution";
  intent.tool = "clarify";
  intent.raw_text = original_input;
  intent.parameters = answers;
  episode.intent = intent;
  episode.context = "ambiguity_resolution";
  episode.learning_delta = "resolved:" + original_input;
  memory_.store(episode);

  spdlog::info("AmbiguityHandler: resolved '{}' -> '{}' (history={} entries)",
               original_input, refined, history.size());
  return refined;
}

AmbiguityHandler::AmbiguityResult
AmbiguityHandler::check(const std::string &user_input,
                        const std::deque<Intent> &history) {
  AmbiguityResult result = check(user_input);

  if (!history.empty() && result.ambiguity_score > 0.0) {
    const Intent &last = history.back();
    std::string lower = user_input;
    std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

    for (const auto &pronoun : {"it", "that", "this", "they", "them"}) {
      if (lower.find(pronoun) != std::string::npos && !last.tool.empty()) {
        size_t pos = lower.find(pronoun);
        if (pos != std::string::npos) {
          std::string resolved = user_input.substr(0, pos) + last.tool +
                                 user_input.substr(pos + strlen(pronoun));
          result = check(resolved);
          result.ambiguity_score *= 0.7;
          spdlog::debug("AmbiguityHandler: resolved pronoun '{}' -> '{}'",
                        pronoun, last.tool);
          break;
        }
      }
    }
  }

  return result;
}

std::vector<AmbiguityHandler::AmbiguityPattern>
AmbiguityHandler::list_patterns() const {
  return patterns_;
}

std::vector<std::string>
AmbiguityHandler::query_similar_requests(const std::string &input) {
  std::vector<std::string> results;
  // Search recent episodes for similar contexts
  auto recent_eps = memory_.recent(50);
  std::string lower = input;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  for (const auto &ep : recent_eps) {
    if (ep.context == "ambiguity_resolution") {
      std::string ep_lower = ep.intent.raw_text;
      std::transform(ep_lower.begin(), ep_lower.end(), ep_lower.begin(),
                     ::tolower);
      // Check if the original request is similar
      if (ep_lower.find(lower) != std::string::npos ||
          lower.find(ep_lower) != std::string::npos) {
        for (const auto &param : ep.intent.parameters) {
          results.push_back(param);
        }
      }
    }
  }

  return results;
}

} // namespace neaigon