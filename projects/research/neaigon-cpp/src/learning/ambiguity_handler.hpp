#pragma once

#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <deque>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// AmbiguityHandler — when the user says something vague like
// "build a URL shortener", this component asks clarifying questions
// to narrow down the specification before the engine acts.
// -------------------------------------------------------------------
class AmbiguityHandler {
public:
  AmbiguityHandler(CausalModel &model, PatternMemory &memory);

  // Check if a user request is ambiguous
  struct AmbiguityResult {
    bool is_ambiguous = false;
    std::vector<std::string> questions;            // Questions to ask the user
    std::vector<std::vector<std::string>> options; // Options per question
    double ambiguity_score = 0.0;
  };

  AmbiguityResult check(const std::string &user_input);

  AmbiguityResult check(const std::string &user_input,
                        const std::deque<Intent> &history);

  // Check an Intent for ambiguity
  AmbiguityResult check_intent(const Intent &intent);

  // Process user's answers to clarification questions
  // Returns a refined spec string that can be passed to other components
  std::string resolve(const std::string &original_input,
                      const std::vector<std::string> &answers);

  // Resolve with conversation history context
  std::string resolve(const std::string &original_input,
                      const std::vector<std::string> &answers,
                      const std::deque<Intent> &history);

  // Known ambiguity patterns
  struct AmbiguityPattern {
    std::string keyword;                     // What triggers this pattern
    std::string question;                    // The question to ask
    std::vector<std::string> common_options; // Common answers
    std::string category;                    // Language, framework, etc.
  };

  std::vector<AmbiguityPattern> list_patterns() const;

private:
  CausalModel &model_;
  PatternMemory &memory_;

  std::vector<AmbiguityPattern> patterns_;

  void init_patterns();

  // Search past episodes for similar contexts
  std::vector<std::string> query_similar_requests(const std::string &input);
};

} // namespace neaigon