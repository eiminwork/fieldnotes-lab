#include "knowledge/documentation_source.hpp"
#include <algorithm>
#include <cctype>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>
#include <unordered_set>

namespace neaigon {

// ===================================================================
// HelpDocSource
// ===================================================================
HelpDocSource::HelpDocSource(const std::string &command,
                             const std::string &help_text,
                             DocumentationParser &parser)
    : command_(command), help_text_(help_text), parser_(parser) {}

std::string HelpDocSource::read() { return help_text_; }

std::vector<DocClaim> HelpDocSource::extract_claims() {
  std::vector<DocClaim> claims;
  CommandDoc doc = parser_.parse_help(command_, help_text_);

  for (const auto &opt : doc.options) {
    DocClaim claim;
    claim.subject = command_;
    claim.source_format = "help";

    if (!opt.long_opt.empty()) {
      claim.predicate = opt.long_opt;
    } else if (!opt.short_opt.empty()) {
      claim.predicate = opt.short_opt;
    }

    claim.parameters.push_back(opt.arg_name);
    claim.confidence = 0.4;

    // Extract verb from description
    std::string desc = opt.description;
    // Find first verb-like word
    std::regex verb_re(
        R"(\b(list|show|display|print|set|get|create|delete|remove|add|find|search|sort|filter|count|format|change|convert|enable|disable|output|send|read|write|copy|move|rename|extract|compress|decompress|install|update|upgrade|build|compile|run|start|stop|restart|status|check|validate|test)\b)");
    std::smatch m;
    if (std::regex_search(desc, m, verb_re)) {
      claim.action = m[1].str();
    }

    // Extract object (what does the verb act on?)
    std::regex object_re(
        R"(\b(FILE|DIRECTORY|DIR|LINE|WORD|BYTE|CHARACTER|STRING|TEXT|NUMBER|OUTPUT|INPUT|VALUE|NAME|PATH|PERMISSION|OWNER|GROUP|SIZE|DATE|TIME|VERSION|STATUS|PROCESS|SERVICE|USER|GROUP|HOST|PORT|NETWORK|CONFIG|SETTING|OPTION)\b)");
    if (std::regex_search(desc, m, object_re)) {
      claim.object = m[1].str();
    }

    claims.push_back(claim);
  }

  spdlog::info("HelpDocSource: extracted {} claims from '{} --help'",
               claims.size(), command_);
  return claims;
}

std::string HelpDocSource::source_id() const { return "help:" + command_; }

// ===================================================================
// ManDocSource
// ===================================================================
ManDocSource::ManDocSource(const std::string &command,
                           const std::string &man_text,
                           DocumentationParser &parser)
    : command_(command), man_text_(man_text), parser_(parser) {}

std::string ManDocSource::read() { return man_text_; }

std::vector<DocClaim> ManDocSource::extract_claims() {
  std::vector<DocClaim> claims;
  CommandDoc doc = parser_.parse_man(command_, man_text_);

  for (const auto &opt : doc.options) {
    DocClaim claim;
    claim.subject = command_;
    claim.source_format = "man";
    if (!opt.long_opt.empty()) {
      claim.predicate = opt.long_opt;
    } else if (!opt.short_opt.empty()) {
      claim.predicate = opt.short_opt;
    }
    claim.parameters.push_back(opt.arg_name);
    claim.confidence = 0.35;

    // Verb extraction same as help
    std::regex verb_re(
        R"(\b(list|show|display|print|set|get|create|delete|remove|add|find|search|sort|filter|count|format|change|convert|enable|disable|output|send|read|write|copy|move|rename|extract|compress|decompress|install|update|upgrade|build|compile|run|start|stop|restart|status|check|validate|test)\b)");
    std::smatch m;
    if (std::regex_search(opt.description, m, verb_re)) {
      claim.action = m[1].str();
    }
    claims.push_back(claim);
  }

  spdlog::info("ManDocSource: extracted {} claims from man '{}'", claims.size(),
               command_);
  return claims;
}

std::string ManDocSource::source_id() const { return "man:" + command_; }

// ===================================================================
// MarkdownDocSource
// ===================================================================
MarkdownDocSource::MarkdownDocSource(const std::string &name,
                                     const std::string &md_text)
    : name_(name), md_text_(md_text) {}

std::string MarkdownDocSource::read() { return md_text_; }

std::vector<DocClaim> MarkdownDocSource::extract_claims() {
  std::vector<DocClaim> claims;
  auto code_claims = extract_from_code_blocks();
  auto text_claims = extract_from_text();
  claims.insert(claims.end(), code_claims.begin(), code_claims.end());
  claims.insert(claims.end(), text_claims.begin(), text_claims.end());
  spdlog::info("MarkdownDocSource: extracted {} claims from '{}'",
               claims.size(), name_);
  return claims;
}

std::vector<DocClaim> MarkdownDocSource::extract_from_code_blocks() {
  std::vector<DocClaim> claims;
  // Match fenced code blocks: ```language\ncode\n```
  std::regex fence_re(R"(```(\w*)\n([\s\S]*?)```)");
  auto begin = std::sregex_iterator(md_text_.begin(), md_text_.end(), fence_re);
  auto end = std::sregex_iterator();

  for (auto it = begin; it != end; ++it) {
    std::string lang = (*it)[1].str();
    std::string code = (*it)[2].str();

    // Extract function/method calls from code
    std::regex func_call_re(R"(\b(\w+)\s*\()");
    auto fbegin = std::sregex_iterator(code.begin(), code.end(), func_call_re);
    auto fend = std::sregex_iterator();
    std::set<std::string> seen;
    for (auto fit = fbegin; fit != fend; ++fit) {
      std::string func = (*fit)[1].str();
      if (seen.find(func) == seen.end() && func.size() < 50) {
        seen.insert(func);
        DocClaim claim;
        claim.subject = func;
        claim.action = func;
        claim.predicate = code.substr(0, std::min<size_t>(100, code.size()));
        claim.source_format = "md";
        claim.confidence = 0.25;
        claims.push_back(claim);
      }
    }
  }
  return claims;
}

std::vector<DocClaim> MarkdownDocSource::extract_from_text() {
  std::vector<DocClaim> claims;
  std::stringstream ss(md_text_);
  std::string line;

  // Extract headings as claim subjects
  std::regex heading_re(R"(^##+\s+(.+)$)");
  // Extract list items that look like API documentation
  std::regex api_item_re(R"(^\s*[\*\-]\s+`([^`]+)`\s*[:=]\s*(.+)$)");
  // Extract parameter documentation
  std::regex param_re(R"(`(\w+)`\s*(:)\s*(.+)$)");

  while (std::getline(ss, line)) {
    std::smatch m;
    if (std::regex_match(line, m, heading_re)) {
      DocClaim claim;
      claim.subject = name_;
      claim.predicate = m[1].str();
      claim.source_format = "md";
      claim.confidence = 0.2;
      claims.push_back(claim);
    }
    if (std::regex_match(line, m, api_item_re)) {
      DocClaim claim;
      claim.subject = m[1].str();
      claim.predicate = m[2].str();
      claim.source_format = "md";
      claim.confidence = 0.3;
      // Try to extract verb from predicate
      std::regex verb_re(
          R"(\b(returns|takes|creates|sets|gets|lists|finds|removes)\b)");
      std::smatch vm;
      std::string predicate_str = m[2].str();
      if (std::regex_search(predicate_str, vm, verb_re)) {
        claim.action = vm[1].str();
      }
      claims.push_back(claim);
    }
  }
  return claims;
}

std::string MarkdownDocSource::source_id() const { return "md:" + name_; }

// ===================================================================
// OpenApiDocSource
// ===================================================================
OpenApiDocSource::OpenApiDocSource(const std::string &name,
                                   const std::string &spec_json)
    : name_(name), spec_json_(spec_json) {}

std::string OpenApiDocSource::read() { return spec_json_; }

std::vector<DocClaim> OpenApiDocSource::extract_claims() {
  std::vector<DocClaim> claims;
  try {
    // Try JSON parse first
    json spec;
    try {
      spec = json::parse(spec_json_);
      is_yaml_ = false;
    } catch (...) {
      spdlog::warn("OpenApiDocSource: not valid JSON, skipping: {}", name_);
      return claims;
    }

    if (spec.contains("paths")) {
      auto path_claims = extract_endpoints(spec);
      claims.insert(claims.end(), path_claims.begin(), path_claims.end());
    }
  } catch (const std::exception &e) {
    spdlog::error("OpenApiDocSource: failed to parse spec '{}': {}", name_,
                  e.what());
  }

  spdlog::info("OpenApiDocSource: extracted {} claims from '{}'", claims.size(),
               name_);
  return claims;
}

std::vector<DocClaim> OpenApiDocSource::extract_endpoints(const json &spec) {
  std::vector<DocClaim> claims;

  if (!spec.contains("paths") || !spec["paths"].is_object())
    return claims;

  // Extract base info
  std::string base_url;
  if (spec.contains("servers") && spec["servers"].is_array() &&
      !spec["servers"].empty()) {
    base_url = spec["servers"][0].value("url", "");
  } else if (spec.contains("host")) {
    base_url = spec["host"];
    if (spec.value("schemes", json::array()).size() > 0) {
      base_url = spec["schemes"][0].get<std::string>() + "://" + base_url;
    } else {
      base_url = "https://" + base_url;
    }
    if (spec.contains("basePath")) {
      base_url += spec["basePath"].get<std::string>();
    }
  }

  const auto &paths = spec["paths"];
  for (auto it = paths.begin(); it != paths.end(); ++it) {
    std::string path = it.key();
    const auto &methods = it.value();

    for (auto mit = methods.begin(); mit != methods.end(); ++mit) {
      std::string method = mit.key();
      if (method == "parameters" || method == "$ref")
        continue;

      const auto &endpoint = mit.value();
      DocClaim claim;
      claim.subject = name_;
      claim.action = method;
      claim.predicate = method + " " + base_url + path;
      claim.returns = endpoint.value("summary", "");
      claim.source_format = "openapi";
      claim.confidence = 0.5;

      // Extract parameters
      if (endpoint.contains("parameters")) {
        for (const auto &param : endpoint["parameters"]) {
          std::string pname = param.value("name", "");
          if (!pname.empty()) {
            claim.parameters.push_back(pname);
          }
        }
      }

      claims.push_back(claim);
    }
  }

  return claims;
}

std::string OpenApiDocSource::source_id() const { return "openapi:" + name_; }

// ===================================================================
// PythonDocSource
// ===================================================================
PythonDocSource::PythonDocSource(const std::string &module_name,
                                 const std::string &help_output)
    : module_name_(module_name), help_output_(help_output) {}

std::string PythonDocSource::read() { return help_output_; }

DocClaim PythonDocSource::parse_signature(const std::string &line) {
  DocClaim claim;
  claim.subject = module_name_;
  claim.source_format = "pydoc";
  claim.confidence = 0.4;

  // Match "func_name(parameters) -> return_type"
  std::regex sig_re(R"((\w[\w_]*)\s*\(([^)]*)\)\s*->\s*(.+))");
  std::smatch m;
  if (std::regex_search(line, m, sig_re)) {
    claim.action = m[1].str();
    std::string params_str = m[2].str();
    // Split parameters by comma
    std::stringstream ps(params_str);
    std::string param;
    while (std::getline(ps, param, ',')) {
      param.erase(0, param.find_first_not_of(" \t"));
      param.erase(param.find_last_not_of(" \t") + 1);
      if (!param.empty())
        claim.parameters.push_back(param);
    }
    claim.returns = m[3].str();
    claim.predicate = line;
    return claim;
  }

  // Match "func_name(parameters)" without return type
  std::regex sig_no_return_re(R"((\w[\w_]*)\s*\(([^)]*)\))");
  if (std::regex_search(line, m, sig_no_return_re)) {
    claim.action = m[1].str();
    std::string params_str = m[2].str();
    std::stringstream ps(params_str);
    std::string param;
    while (std::getline(ps, param, ',')) {
      param.erase(0, param.find_first_not_of(" \t"));
      param.erase(param.find_last_not_of(" \t") + 1);
      if (!param.empty())
        claim.parameters.push_back(param);
    }
    claim.predicate = line;
    return claim;
  }

  claim.predicate = line;
  return claim;
}

std::vector<DocClaim> PythonDocSource::extract_claims() {
  std::vector<DocClaim> claims;
  std::stringstream ss(help_output_);
  std::string line;
  std::regex func_start_re(R"(^(\w[\w_]*)\s*\()");
  bool in_functions = false;

  while (std::getline(ss, line)) {
    // Skip module-level description
    if (line.find("Help on") != std::string::npos ||
        line.find("module") != std::string::npos) {
      in_functions = true;
      continue;
    }

    // Skip blank lines and indented bodies
    if (line.empty() || (line[0] == ' ' && line.size() > 1 && line[1] == ' '))
      continue;

    // Try to parse as function signature
    if (in_functions && line.find('(') != std::string::npos &&
        line.size() < 200) {
      DocClaim claim = parse_signature(line);
      if (!claim.action.empty()) {
        claims.push_back(claim);
      }
    }
  }

  // Also search for " = " assignments (class methods, etc.)
  std::regex assign_re(R"((\w[\w_]*)\s*=\s*(.+))");
  auto begin =
      std::sregex_iterator(help_output_.begin(), help_output_.end(), assign_re);
  auto end = std::sregex_iterator();
  for (auto it = begin; it != end; ++it) {
    DocClaim claim;
    claim.subject = module_name_;
    claim.action = (*it)[1].str();
    claim.predicate = (*it)[2].str();
    claim.source_format = "pydoc";
    claim.confidence = 0.2;
    claims.push_back(claim);
  }

  spdlog::info("PythonDocSource: extracted {} claims from '{}'", claims.size(),
               module_name_);
  return claims;
}

std::string PythonDocSource::source_id() const {
  return "pydoc:" + module_name_;
}

// ===================================================================
// FormatDetector
// ===================================================================
FormatDetector::Format FormatDetector::detect(const std::string &content,
                                              const std::string &hint) {
  // Use hint if provided
  if (!hint.empty()) {
    std::string h = hint;
    std::transform(h.begin(), h.end(), h.begin(), ::tolower);
    if (h == "help" || h == "--help")
      return Format::HELP;
    if (h == "man" || h == "manual")
      return Format::MAN;
    if (h == "md" || h == "markdown" || h == ".md")
      return Format::MARKDOWN;
    if (h == "openapi" || h == "swagger" || h == "json")
      return Format::OPENAPI_JSON;
    if (h == "yaml" || h == "yml")
      return Format::OPENAPI_YAML;
    if (h == "pydoc" || h == "python" || h == "py")
      return Format::PYTHON_HELP;
    if (h == "sphinx" || h == "rst")
      return Format::SPHINX_RST;
    if (h == "html" || h == "htm")
      return Format::HTML_DOC;
  }

  // Detect from content
  if (content.size() < 20)
    return Format::UNKNOWN;

  // Check for OpenAPI/Swagger JSON
  if (content[0] == '{' || content[0] == '[') {
    try {
      json j = json::parse(content);
      if (j.contains("openapi") || j.contains("swagger") ||
          j.contains("paths")) {
        return Format::OPENAPI_JSON;
      }
    } catch (...) {
      // Not JSON
    }
  }

  // Check for Markdown
  if (content.find("```") != std::string::npos ||
      content.find("## ") != std::string::npos ||
      content.find("# ") != std::string::npos) {
    return Format::MARKDOWN;
  }

  // Check for Python help output
  if (content.find("Help on") != std::string::npos &&
      (content.find("module") != std::string::npos ||
       content.find("function") != std::string::npos ||
       content.find("class") != std::string::npos)) {
    return Format::PYTHON_HELP;
  }

  // Check for --help output
  if (content.find("--help") != std::string::npos ||
      content.find("usage:") != std::string::npos ||
      content.find("Usage:") != std::string::npos) {
    return Format::HELP;
  }

  // Check for man page format
  if (content.find("SYNOPSIS") != std::string::npos &&
      content.find("DESCRIPTION") != std::string::npos &&
      content.find("OPTIONS") != std::string::npos) {
    return Format::MAN;
  }

  // Check for Sphinx RST
  if (content.find(".. function::") != std::string::npos ||
      content.find(".. class::") != std::string::npos ||
      content.find(".. module::") != std::string::npos) {
    return Format::SPHINX_RST;
  }

  // Check for HTML
  if (content.find("<html") != std::string::npos ||
      content.find("<!DOCTYPE html") != std::string::npos ||
      (content.find("<div") != std::string::npos &&
       content.find("</div>") != std::string::npos)) {
    return Format::HTML_DOC;
  }

  return Format::UNKNOWN;
}

std::unique_ptr<DocumentationSource>
FormatDetector::create(const std::string &name, const std::string &content,
                       Format fmt, DocumentationParser &parser) {
  switch (fmt) {
  case Format::HELP:
    return std::make_unique<HelpDocSource>(name, content, parser);
  case Format::MAN:
    return std::make_unique<ManDocSource>(name, content, parser);
  case Format::MARKDOWN:
    return std::make_unique<MarkdownDocSource>(name, content);
  case Format::OPENAPI_JSON:
  case Format::OPENAPI_YAML:
    return std::make_unique<OpenApiDocSource>(name, content);
  case Format::PYTHON_HELP:
    return std::make_unique<PythonDocSource>(name, content);
  default:
    spdlog::warn("FormatDetector: unknown format for '{}', trying Markdown",
                 name);
    // Default to Markdown for unknown formats (most flexible)
    return std::make_unique<MarkdownDocSource>(name, content);
  }
}

} // namespace neaigon