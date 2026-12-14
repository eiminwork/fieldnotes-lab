#include "learning/llm_doc_parser.hpp"
#include <algorithm>
#include <array>
#include <cctype>
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>
#include <sys/wait.h>
#include <unistd.h>

namespace neaigon {

LLMDocParser::LLMDocParser() {
  llm_available_ = check_llm_available();
  if (llm_available_) {
    spdlog::info("LLMDocParser: TinyLlama available at '{}'", llama_path_);
  } else {
    spdlog::info("LLMDocParser: TinyLlama not found, using heuristic fallback");
  }
}

void LLMDocParser::set_llama_path(const std::string &path) {
  llama_path_ = path;
  llm_available_ = check_llm_available();
}

bool LLMDocParser::check_llm_available() {
  // Check if llama-cli exists on PATH or at the configured path
  std::string cmd = "which " + llama_path_ + " 2>/dev/null";
  FILE *fp = popen(cmd.c_str(), "r");
  if (!fp)
    return false;
  char buf[256];
  bool found = fgets(buf, sizeof(buf), fp) != nullptr;
  pclose(fp);
  return found;
}

std::string LLMDocParser::run_llama(const std::string &prompt,
                                    int timeout_sec) {
  if (!llm_available_)
    return "";

  // Write prompt to a temp file and pipe it to llama-cli
  std::string tmpfile = "/tmp/neaigon_llm_prompt_XXXXXX";
  char tmpl[] = "/tmp/neaigon_llm_prompt_XXXXXX";
  int fd = mkstemp(tmpl);
  if (fd == -1)
    return "";
  FILE *tmp = fdopen(fd, "w");
  if (!tmp) {
    close(fd);
    return "";
  }
  fprintf(tmp, "%s", prompt.c_str());
  fclose(tmp);

  std::string cmd = llama_path_ + " --prompt-file " + std::string(tmpl) +
                    " --temp 0.1 --top-p 0.9 --n-predict 1024 2>/dev/null";

  std::array<char, 128> buffer;
  std::string result;
  FILE *fp = popen(cmd.c_str(), "r");
  if (fp) {
    while (fgets(buffer.data(), buffer.size(), fp) != nullptr) {
      result += buffer.data();
    }
    pclose(fp);
  }

  unlink(tmpl);
  return result;
}

std::string LLMDocParser::build_claim_extraction_prompt(
    const std::string &name, const std::string &content,
    const std::string &format_hint) const {
  std::string prompt =
      R"(You are a documentation parser. Extract structured claims from the following documentation.
For each function, command, or API endpoint, output a JSON object with these fields:
- "subject": the name of the function/command/endpoint
- "action": the verb describing what it does (e.g., "list", "create", "split", "sort")
- "object": what it acts on (e.g., "files", "strings", "data")
- "parameters": array of parameter names (if any)
- "returns": what it returns (if any)
- "description": a brief description

Output a JSON array of objects. Only output the JSON array, no other text.
If no claims can be extracted, output an empty array [].

Documentation name: )" +
      name + "\nFormat: " + format_hint + "\n\n---\n" +
      content.substr(0, 3000) + // Limit to avoid token overflow
      "\n---\n\nJSON output:\n";
  return prompt;
}

bool LLMDocParser::parse_llm_output(const std::string &llm_output,
                                    std::vector<DocClaim> &out_claims,
                                    const std::string &default_subject) {
  // Try to find and parse a JSON array in the LLM output
  std::regex json_array_re(R"(\[\s*\{.*\}\s*\])");
  std::smatch m;
  std::string cleaned = llm_output;
  // Remove any markdown code block markers
  cleaned = std::regex_replace(cleaned, std::regex("```json"), "");
  cleaned = std::regex_replace(cleaned, std::regex("```"), "");

  if (std::regex_search(cleaned, m, json_array_re)) {
    try {
      auto j = json::parse(m[0].str());
      if (j.is_array()) {
        for (const auto &item : j) {
          DocClaim claim;
          claim.subject = item.value("subject", default_subject);
          claim.action = item.value("action", "");
          claim.object = item.value("object", "");
          claim.returns = item.value("returns", "");
          claim.predicate = item.value("description", "");
          claim.source_format = "llm_parsed";
          claim.confidence = 0.5; // Lower confidence, sandbox must verify

          if (item.contains("parameters") && item["parameters"].is_array()) {
            for (const auto &p : item["parameters"]) {
              claim.parameters.push_back(p.get<std::string>());
            }
          }

          if (!claim.action.empty()) {
            out_claims.push_back(claim);
          }
        }
        spdlog::info("LLMDocParser: LLM extracted {} claims",
                     out_claims.size());
        return !out_claims.empty();
      }
    } catch (const std::exception &e) {
      spdlog::warn("LLMDocParser: failed to parse LLM output: {}", e.what());
    }
  }
  return false;
}

bool LLMDocParser::try_parse_with_llm(const std::string &name,
                                      const std::string &content,
                                      const std::string &format_hint,
                                      std::vector<DocClaim> &out_claims) {
  stats_.total_attempts++;
  if (!llm_available_)
    return false;

  std::string prompt =
      build_claim_extraction_prompt(name, content, format_hint);
  std::string llm_output = run_llama(prompt);

  if (llm_output.empty()) {
    spdlog::warn("LLMDocParser: LLM returned empty output");
    return false;
  }

  if (parse_llm_output(llm_output, out_claims, name)) {
    stats_.successful_parses++;
    stats_.total_claims_generated += out_claims.size();
    return true;
  }

  return false;
}

std::vector<DocClaim>
LLMDocParser::fallback_extract_claims(const std::string &name,
                                      const std::string &content,
                                      const std::string &format_hint) {
  std::vector<DocClaim> claims;

  // Try each extraction method
  auto func_claims = extract_function_patterns(content);
  claims.insert(claims.end(), func_claims.begin(), func_claims.end());

  auto ep_claims = extract_endpoint_patterns(content);
  claims.insert(claims.end(), ep_claims.begin(), ep_claims.end());

  auto heading_claims = extract_heading_patterns(content);
  claims.insert(claims.end(), heading_claims.begin(), heading_claims.end());

  auto bullet_claims = extract_bullet_patterns(content);
  claims.insert(claims.end(), bullet_claims.begin(), bullet_claims.end());

  spdlog::info("LLMDocParser: fallback extracted {} claims from '{}'",
               claims.size(), name);
  return claims;
}

std::vector<DocClaim>
LLMDocParser::extract_function_patterns(const std::string &content) {
  std::vector<DocClaim> claims;

  // Match function/method declarations: name(args) or Name::method(args)
  std::regex func_re(
      R"(([a-zA-Z_][\w]*)(?:\s*\(([^)]*)\))\s*(?:->\s*(\w[\w\s]*))?)");
  auto begin = std::sregex_iterator(content.begin(), content.end(), func_re);
  auto end = std::sregex_iterator();

  std::set<std::string> seen;
  for (auto it = begin; it != end; ++it) {
    std::string name_str = (*it)[1].str();
    std::string params_str = (*it)[2].str();
    std::string return_str = (*it)[3].str();

    if (name_str.size() < 50 && seen.find(name_str) == seen.end()) {
      seen.insert(name_str);
      DocClaim claim;
      claim.subject = name_str;
      claim.action = name_str;
      claim.returns = return_str;
      claim.predicate =
          return_str.empty() ? "function call" : "returns " + return_str;
      claim.source_format = "heuristic";
      claim.confidence = 0.3;

      // Parse parameters
      std::stringstream ss(params_str);
      std::string param;
      while (std::getline(ss, param, ',')) {
        param.erase(0, param.find_first_not_of(" \t"));
        param.erase(param.find_last_not_of(" \t") + 1);
        if (!param.empty())
          claim.parameters.push_back(param);
      }

      claims.push_back(claim);
    }
  }

  return claims;
}

std::vector<DocClaim>
LLMDocParser::extract_endpoint_patterns(const std::string &content) {
  std::vector<DocClaim> claims;

  // Match HTTP method + path patterns: GET /api/..., POST /api/...
  std::regex endpoint_re(
      R"(\b(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\s+(/\S+))");
  auto begin =
      std::sregex_iterator(content.begin(), content.end(), endpoint_re);
  auto end = std::sregex_iterator();

  std::set<std::string> seen;
  for (auto it = begin; it != end; ++it) {
    std::string method = (*it)[1].str();
    std::string path = (*it)[2].str();
    std::string key = method + " " + path;

    if (seen.find(key) == seen.end()) {
      seen.insert(key);
      DocClaim claim;
      claim.subject = key;
      claim.action = method;
      claim.object = path;
      claim.predicate = method + " endpoint at " + path;
      claim.source_format = "heuristic";
      claim.confidence = 0.4;
      claims.push_back(claim);
    }
  }

  return claims;
}

std::vector<DocClaim>
LLMDocParser::extract_heading_patterns(const std::string &content) {
  std::vector<DocClaim> claims;

  // Match Markdown headings followed by a description
  std::regex heading_re(R"(^##+\s+(.+)$[\s\S]*?(?=^##|\Z))");
  auto begin = std::sregex_iterator(content.begin(), content.end(), heading_re);
  auto end = std::sregex_iterator();

  for (auto it = begin; it != end; ++it) {
    std::string heading = (*it)[1].str();
    // Only keep headings that look like function names
    if (heading.find('(') != std::string::npos ||
        heading.find("::") != std::string::npos) {
      DocClaim claim;
      claim.subject = heading;
      claim.action = heading.substr(0, heading.find('('));
      claim.predicate = heading;
      claim.source_format = "heuristic";
      claim.confidence = 0.25;
      claims.push_back(claim);
    }
  }

  return claims;
}

std::vector<DocClaim>
LLMDocParser::extract_bullet_patterns(const std::string &content) {
  std::vector<DocClaim> claims;

  // Match bullet items that look like API/function docs
  std::regex bullet_re(
      R"(^\s*[\*\-]\s+`?([a-zA-Z_]\w*(?:\.\w+)*\([^)]*\))`?\s*(?:[:=-]\s*)?(.+)$)");
  auto begin = std::sregex_iterator(content.begin(), content.end(), bullet_re);
  auto end = std::sregex_iterator();

  for (auto it = begin; it != end; ++it) {
    std::string func_name = (*it)[1].str();
    std::string description = (*it)[2].str();

    DocClaim claim;
    claim.subject = func_name;
    claim.predicate = description;
    claim.source_format = "heuristic";
    claim.confidence = 0.35;

    // Extract verb from description
    std::regex verb_re(
        R"(\b(returns|takes|creates|sets|gets|lists|finds|removes|splits|joins|maps|filters|reduces)\b)");
    std::smatch m;
    if (std::regex_search(description, m, verb_re)) {
      claim.action = m[1].str();
    }

    claims.push_back(claim);
  }

  return claims;
}

} // namespace neaigon
// Note: The name parameter is passed to parse_llm_output via try_parse_with_llm
