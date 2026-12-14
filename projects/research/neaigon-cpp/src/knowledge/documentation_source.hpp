#pragma once

#include "knowledge/documentation_parser.hpp"
#include "types.hpp"
#include <memory>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// DocClaim — a structured claim extracted from any documentation format.
// The engine will verify each claim via sandbox experimentation.
// -------------------------------------------------------------------
struct DocClaim {
  std::string subject;   // "std::sort", "ls", "str.split"
  std::string predicate; // "sorts elements in ascending order"
  std::string action;    // "sort", "list", "split" (verb extracted)
  std::string object;    // "elements", "files", "strings" (noun extracted)
  std::vector<std::string> parameters; // ["first, last"], ["FILE"], ["sep"]
  std::string returns;       // "void", "list of strings", "sorted range"
  std::string source_format; // "help", "man", "md", "openapi", "sphinx", "html"
  double confidence = 0.3;   // Prior confidence, updated after verification
  bool verified = false;     // After sandbox test
};

// -------------------------------------------------------------------
// DocumentationSource — abstract base for reading documentation in any
// format and extracting structured claims.
// -------------------------------------------------------------------
class DocumentationSource {
public:
  virtual ~DocumentationSource() = default;

  // Read documentation from a source (file, URL, process output)
  // Returns raw text content.
  virtual std::string read() = 0;

  // Extract structured claims from the raw text.
  // Subclasses implement format-specific parsing.
  virtual std::vector<DocClaim> extract_claims() = 0;

  // Get the source identifier (e.g., "man:ls", "file:README.md",
  // "python:str.split")
  virtual std::string source_id() const = 0;

  // Get the format name
  virtual std::string format_name() const = 0;
};

// -------------------------------------------------------------------
// HelpDocSource — wraps existing --help parsing into DocumentationSource
// -------------------------------------------------------------------
class HelpDocSource : public DocumentationSource {
public:
  HelpDocSource(const std::string &command, const std::string &help_text,
                DocumentationParser &parser);

  std::string read() override;
  std::vector<DocClaim> extract_claims() override;
  std::string source_id() const override;
  std::string format_name() const override { return "help"; }

private:
  std::string command_;
  std::string help_text_;
  DocumentationParser &parser_;
};

// -------------------------------------------------------------------
// ManDocSource — wraps existing man page parsing
// -------------------------------------------------------------------
class ManDocSource : public DocumentationSource {
public:
  ManDocSource(const std::string &command, const std::string &man_text,
               DocumentationParser &parser);

  std::string read() override;
  std::vector<DocClaim> extract_claims() override;
  std::string source_id() const override;
  std::string format_name() const override { return "man"; }

private:
  std::string command_;
  std::string man_text_;
  DocumentationParser &parser_;
};

// -------------------------------------------------------------------
// MarkdownDocSource — parses Markdown documentation for code examples
// and structured descriptions. Extracts fenced code blocks, headings,
// and list items that describe API functions or CLI commands.
// -------------------------------------------------------------------
class MarkdownDocSource : public DocumentationSource {
public:
  MarkdownDocSource(const std::string &name, const std::string &md_text);

  std::string read() override;
  std::vector<DocClaim> extract_claims() override;
  std::string source_id() const override;
  std::string format_name() const override { return "md"; }

private:
  std::string name_;
  std::string md_text_;

  // Extract function-like claims from Markdown code blocks
  // e.g., "```python\nprint('hello')\n```" → "print" function
  std::vector<DocClaim> extract_from_code_blocks();

  // Extract claims from list items and headings
  std::vector<DocClaim> extract_from_text();
};

// -------------------------------------------------------------------
// OpenApiDocSource — parses OpenAPI/Swagger specs (JSON/YAML) into
// API endpoint claims that can be verified via curl experiments.
// -------------------------------------------------------------------
class OpenApiDocSource : public DocumentationSource {
public:
  OpenApiDocSource(const std::string &name, const std::string &spec_json);

  std::string read() override;
  std::vector<DocClaim> extract_claims() override;
  std::string source_id() const override;
  std::string format_name() const override { return "openapi"; }

private:
  std::string name_;
  std::string spec_json_;
  bool is_yaml_ = false;

  // Parse paths, methods, parameters, responses
  std::vector<DocClaim> extract_endpoints(const json &spec);
};

// -------------------------------------------------------------------
// PythonDocSource — parses Python help() / pydoc output into function
// signature claims. Built on the Layer 2 Python sandbox capability.
// -------------------------------------------------------------------
class PythonDocSource : public DocumentationSource {
public:
  PythonDocSource(const std::string &module_name,
                  const std::string &help_output);

  std::string read() override;
  std::vector<DocClaim> extract_claims() override;
  std::string source_id() const override;
  std::string format_name() const override { return "pydoc"; }

private:
  std::string module_name_;
  std::string help_output_;

  // Parse "func_name(parameters) -> return_type" patterns
  DocClaim parse_signature(const std::string &line);
};

// -------------------------------------------------------------------
// FormatDetector — identifies documentation format from content and
// creates the appropriate DocumentationSource.
// -------------------------------------------------------------------
class FormatDetector {
public:
  enum class Format {
    UNKNOWN,
    HELP,
    MAN,
    MARKDOWN,
    OPENAPI_JSON,
    OPENAPI_YAML,
    PYTHON_HELP,
    SPHINX_RST,
    HTML_DOC
  };

  // Detect format from content heuristics
  static Format detect(const std::string &content,
                       const std::string &hint = "");

  // Create the appropriate source
  static std::unique_ptr<DocumentationSource>
  create(const std::string &name, const std::string &content, Format fmt,
         DocumentationParser &parser);
};

} // namespace neaigon