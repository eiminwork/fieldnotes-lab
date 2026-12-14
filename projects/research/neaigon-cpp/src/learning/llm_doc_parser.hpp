#pragma once

#include "knowledge/documentation_source.hpp"
#include "types.hpp"
#include <functional>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// LLMDocParser — Phase 0: Uses a small frozen LLM (TinyLlama) to
// generate structured claims from ANY documentation format (HTML, PDF,
// blog, StackOverflow). The LLM generates hypotheses; the sandbox
// verifies them before they enter the causal graph.
//
// When no LLM is available, falls back to regex-based extraction.
// -------------------------------------------------------------------
class LLMDocParser {
public:
  LLMDocParser();

  // Try to use TinyLlama to parse documentation content
  // Returns true if LLM is available and generated claims
  bool try_parse_with_llm(const std::string &name, const std::string &content,
                          const std::string &format_hint,
                          std::vector<DocClaim> &out_claims);

  // Set the path to the llama-cli binary
  void set_llama_path(const std::string &path);

  // Check if TinyLlama is available
  bool is_llm_available() const { return llm_available_; }

  // Fallback: extract structured claims from any text using heuristics
  // Used when LLM is unavailable or fails
  std::vector<DocClaim> fallback_extract_claims(const std::string &name,
                                                const std::string &content,
                                                const std::string &format_hint);

  // Statistics
  struct LLMParseStats {
    int total_attempts = 0;
    int successful_parses = 0;
    int total_claims_generated = 0;
  };
  const LLMParseStats &stats() const { return stats_; }

private:
  std::string llama_path_ = "llama-cli";
  bool llm_available_ = false;
  LLMParseStats stats_;

  // Check if llama-cli is available on PATH
  bool check_llm_available();

  // Run llama-cli subprocess with a prompt and return output
  std::string run_llama(const std::string &prompt, int timeout_sec = 10);

  // Build a prompt for the LLM to extract structured claims from docs
  std::string
  build_claim_extraction_prompt(const std::string &name,
                                const std::string &content,
                                const std::string &format_hint) const;

  // Parse LLM JSON output into DocClaim vector
  bool parse_llm_output(const std::string &llm_output,
                        std::vector<DocClaim> &out_claims,
                        const std::string &default_subject = "");

  // --- Heuristic fallback methods ---

  // Extract function-like patterns: name(args) or name::name(args)
  std::vector<DocClaim> extract_function_patterns(const std::string &content);

  // Extract API endpoint patterns: METHOD /path
  std::vector<DocClaim> extract_endpoint_patterns(const std::string &content);

  // Extract heading/description pairs
  std::vector<DocClaim> extract_heading_patterns(const std::string &content);

  // Extract bullet-list items that look like API docs
  std::vector<DocClaim> extract_bullet_patterns(const std::string &content);
};

} // namespace neaigon