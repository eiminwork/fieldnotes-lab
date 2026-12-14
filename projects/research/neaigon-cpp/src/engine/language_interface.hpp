#pragma once

#include "types.hpp"
#include <functional>
#include <memory>
#include <string>

namespace neaigon {

// -------------------------------------------------------------------
// LanguageInterface — translates natural language to structured intents.
// Uses ollama via Python bridge as the primary parser.
// Falls back to minimal heuristic patterns when ollama is unavailable.
// -------------------------------------------------------------------
class LanguageInterface {
public:
  LanguageInterface();
  ~LanguageInterface();

  // Initialize: configure paths
  void init(const std::string &model_path = "",
            const std::string &llama_cli_path = "",
            const std::string &ollama_model = "llama3.2:3b");

  // Parse natural language into a structured Intent
  struct ParseResult {
    Intent intent;
    double confidence = 0.0;
    std::string raw_response;
  };
  ParseResult parse(const std::string &user_text);

  // Verbalise an observation back into natural language
  std::string verbalise(const Intent &intent, const Observation &obs);

  // Check if ollama is available
  bool is_ready() const { return ready_; }

  // Get the model name
  std::string model_path() const { return model_path_; }

  // Generate a download script for the model
  static std::string generate_download_script(const std::string &dest_path);

  // Quick test: translate a simple command without a full model
  static Intent heuristic_parse(const std::string &user_text);

  // Static: check if ollama is running
  static bool check_ollama();

private:
  // Run ollama (via Python bridge) and get response
  std::string run_ollama(const std::string &prompt, int max_tokens = 256,
                         double temp = 0.0);

  // Build the prompt for the LLM
  std::string build_parse_prompt(const std::string &user_text) const;

  // Build the prompt for verbalisation
  std::string build_verbalise_prompt(const Intent &intent,
                                     const Observation &obs) const;

  // Parse JSON response from LLM
  ParseResult parse_llm_response(const std::string &response) const;

  std::string model_path_;
  std::string llama_cli_path_;
  std::string ollama_model_;
  bool ready_ = false;
};

} // namespace neaigon