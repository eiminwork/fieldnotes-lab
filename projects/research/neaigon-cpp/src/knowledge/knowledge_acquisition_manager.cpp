#include "knowledge/knowledge_acquisition_manager.hpp"
#include <algorithm>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

KnowledgeAcquisitionManager::KnowledgeAcquisitionManager(
    CausalModel &model, PatternMemory &memory, ExperimentQueue &exp_queue)
    : model_(model), memory_(memory), exp_queue_(exp_queue) {
  spdlog::info("KnowledgeAcquisitionManager created");
}

// ===================================================================
// Main Entry Points
// ===================================================================

size_t KnowledgeAcquisitionManager::process_documentation(
    const std::string &name, const std::string &content,
    const std::string &format_hint) {

  // Auto-detect format
  auto fmt = FormatDetector::detect(content, format_hint);
  if (fmt == FormatDetector::Format::UNKNOWN) {
    spdlog::warn("KnowledgeAcquisitionManager: unknown doc format for '{}'",
                 name);
    return 0;
  }

  // Create the appropriate source
  auto source = FormatDetector::create(name, content, fmt, doc_parser_);
  if (!source) {
    spdlog::warn(
        "KnowledgeAcquisitionManager: failed to create source for '{}'", name);
    return 0;
  }

  // Process it
  size_t before = stats_.total_claims_extracted;
  process_source(*source);
  size_t extracted = stats_.total_claims_extracted - before;

  stats_.total_sources_processed++;
  return extracted;
}

size_t KnowledgeAcquisitionManager::process_help(const std::string &command,
                                                 const std::string &help_text) {
  return process_documentation(command, help_text, "help");
}

size_t KnowledgeAcquisitionManager::process_man(const std::string &command,
                                                const std::string &man_text) {
  return process_documentation(command, man_text, "man");
}

void KnowledgeAcquisitionManager::process_source(DocumentationSource &source) {
  spdlog::info("KnowledgeAcquisitionManager: processing '{}' ({})",
               source.source_id(), source.format_name());

  // Extract claims
  auto claims = source.extract_claims();
  stats_.total_claims_extracted += claims.size();

  // Process each claim
  for (const auto &claim : claims) {
    process_claim(claim);
  }

  // If the source is a help/man source, do semantic extraction
  if (source.format_name() == "help" || source.format_name() == "man") {
    std::string command = source.source_id();
    auto colon_pos = command.find(':');
    if (colon_pos != std::string::npos) {
      command = command.substr(colon_pos + 1);
    }

    auto doc = doc_parser_.parse_help(command, source.read());
    auto extractions = semantic_extractor_.extract_from_doc(doc);
    semantic_extractor_.learn_into_graph(model_, command, extractions);
    update_cross_patterns(command, extractions);
    stats_.total_semantic_concepts += extractions.size();
  }

  spdlog::info(
      "KnowledgeAcquisitionManager: processed '{}' -> {} claims, {} concepts",
      source.source_id(), claims.size(), stats_.total_semantic_concepts);
}

void KnowledgeAcquisitionManager::process_claim(const DocClaim &claim) {
  std::string node_id;

  // Create a node for the claim subject
  if (!claim.subject.empty()) {
    // Determine node type based on source format
    NodeType nt = NodeType::ABSTRACT;
    if (claim.source_format == "help" || claim.source_format == "man") {
      nt = NodeType::COMMAND;
    } else if (claim.source_format == "openapi") {
      nt = NodeType::API_ENDPOINT;
    } else if (claim.source_format == "pydoc") {
      nt = NodeType::ABSTRACT;
    } else if (claim.source_format == "md") {
      nt = NodeType::ABSTRACT;
    }

    node_id = claim.subject;
    model_.ensure_node(node_id, nt, claim.subject);

    // If we have a predicate, create a documentation node for it
    if (!claim.predicate.empty()) {
      std::string doc_node = node_id + "_" + claim.source_format + "_claim";
      model_.ensure_node(doc_node, NodeType::DOCUMENTATION, claim.predicate);
      model_.add_edge(node_id, doc_node, "documented_by", ProvenanceType::DOCUMENTATION);
      model_.mark_verified(doc_node); // It's a doc claim, verified when tested
    }

    // If we have an action (verb), create semantic edges
    if (!claim.action.empty()) {
      std::string verb_node = "verb:" + claim.action;
      model_.ensure_node(verb_node, NodeType::CONCEPT, "verb: " + claim.action);
      model_.add_edge(verb_node, node_id, "satisfied_by", ProvenanceType::DOCUMENTATION);
      model_.add_edge(node_id, verb_node, "does", ProvenanceType::DOCUMENTATION);
    }

    // If we have an object, create object edges
    if (!claim.object.empty()) {
      std::string obj_node = "object:" + claim.object;
      model_.ensure_node(obj_node, NodeType::CONCEPT,
                         "object: " + claim.object);
      model_.add_edge(node_id, obj_node, "acts_on", ProvenanceType::DOCUMENTATION);
    }

    // Record parameters
    if (!claim.parameters.empty()) {
      std::string params_str;
      for (const auto &p : claim.parameters) {
        if (!params_str.empty())
          params_str += ", ";
        params_str += p;
      }
      std::string param_node = node_id + "_params";
      model_.ensure_node(param_node, NodeType::SPEC_PARAMETER, params_str);
      model_.add_edge(node_id, param_node, "has_params", ProvenanceType::DOCUMENTATION);
    }
  }

  // Queue verification experiments for claims with reasonable confidence
  if (claim.confidence >= 0.3 && !claim.subject.empty() &&
      !claim.predicate.empty()) {
    queue_claim_verification(claim);
  }
}

// ===================================================================
// Claim Verification
// ===================================================================

void KnowledgeAcquisitionManager::queue_claim_verification(
    const DocClaim &claim) {
  // Build an experiment from the claim
  Experiment exp;
  exp.id = "claim:" + claim.subject + ":" + claim.action;
  exp.description = claim.predicate;
  exp.expected_effect = claim.predicate;
  exp.uncertainty = 1.0 - claim.confidence;
  exp.priority = static_cast<int>(claim.confidence * 100);

  // For CLI command claims: try the command + option
  if (claim.source_format == "help" || claim.source_format == "man") {
    exp.baseline_action.command = claim.subject;
    exp.baseline_action.args = {};
    exp.baseline_action.timeout_seconds = 10;
    exp.option_action.command = claim.subject;

    // Extract option from predicate (e.g., "--all" or "-a")
    if (!claim.predicate.empty()) {
      // Check if predicate looks like an option
      if (claim.predicate.find("--") == 0 || claim.predicate.find("-") == 0) {
        exp.option_action.args = {claim.predicate, "/tmp"};
      } else {
        exp.option_action.args = {"/tmp"};
      }
    }

    exp.option_action.timeout_seconds = 10;
  }

  // For Python function claims: generate test program
  else if (claim.source_format == "pydoc" && !claim.action.empty()) {
    std::string test_code = "import sys\n";
    if (!claim.subject.empty() && claim.subject != claim.action) {
      // Method like str.split
      auto dot_pos = claim.action.find('.');
      if (dot_pos != std::string::npos) {
        std::string cls = claim.action.substr(0, dot_pos);
        std::string method = claim.action.substr(dot_pos + 1);
        test_code += "try:\n";
        test_code += "    result = " + claim.action + "('test')\n";
        test_code += "    print(repr(result))\n";
        test_code += "except Exception as e:\n";
        test_code += "    print(f'Error: {e}')\n";
      } else {
        test_code += "try:\n";
        test_code += "    result = " + claim.action + "()\n";
        test_code += "    print(repr(result))\n";
        test_code += "except Exception as e:\n";
        test_code += "    print(f'Error: {e}')\n";
      }
    } else {
      test_code += "try:\n";
      test_code += "    result = " + claim.action + "()\n";
      test_code += "    print(repr(result))\n";
      test_code += "except Exception as e:\n";
      test_code += "    print(f'Error: {e}')\n";
    }

    exp.option_action.command = "python3";
    exp.option_action.args = {"-c", test_code};
    exp.option_action.timeout_seconds = 10;
    exp.baseline_action.command = "echo";
    exp.baseline_action.args = {"pydoc_test"};
  }

  // For API endpoint claims: try curl
  else if (claim.source_format == "openapi" && !claim.predicate.empty()) {
    // Parse "GET /api/urls" from predicate
    std::regex api_re(R"((GET|POST|PUT|DELETE|PATCH)\s+(https?://[^\s]+))");
    std::smatch m;
    if (std::regex_search(claim.predicate, m, api_re)) {
      std::string method = m[1].str();
      std::string url = m[2].str();

      std::string curl_cmd = "curl -s -o /dev/null -w '%{http_code}'";
      if (method == "POST" || method == "PUT" || method == "PATCH") {
        curl_cmd += " -X " + method + " -H 'Content-Type: application/json'";
        curl_cmd += " -d '{}'";
      } else if (method == "DELETE") {
        curl_cmd += " -X DELETE";
      }
      curl_cmd += " " + url;

      exp.option_action.command = "sh";
      exp.option_action.args = {"-c", curl_cmd};
      exp.option_action.timeout_seconds = 15;
      exp.baseline_action.command = "echo";
      exp.baseline_action.args = {"api_test"};
    }
  }

  // Only enqueue if we have a meaningful command
  if (!exp.option_action.command.empty()) {
    exp_queue_.enqueue(exp);
    spdlog::debug("KnowledgeAcquisitionManager: queued claim '{}'", exp.id);
  }
}

// ===================================================================
// Cross-Command Pattern Learning
// ===================================================================

void KnowledgeAcquisitionManager::update_cross_patterns(
    const std::string &command,
    const std::vector<SemanticExtractor::VerbObject> &extractions) {

  for (const auto &vo : extractions) {
    if (!vo.verb.empty()) {
      auto &cmds = verb_to_commands_[vo.verb];
      if (std::find(cmds.begin(), cmds.end(), command) == cmds.end()) {
        cmds.push_back(command);
      }
    }
    if (!vo.object.empty()) {
      auto &cmds = object_to_commands_[vo.object];
      if (std::find(cmds.begin(), cmds.end(), command) == cmds.end()) {
        cmds.push_back(command);
      }
    }
  }
}

void KnowledgeAcquisitionManager::learn_cross_command_patterns() {
  // Find verbs shared by multiple commands (these represent transferable
  // skills)
  size_t shared_verb_count = 0;
  for (const auto &[verb, cmds] : verb_to_commands_) {
    if (cmds.size() >= 2) {
      shared_verb_count++;

      // Create or update a meta-node for this cross-command pattern
      std::string pattern_node = "pattern:verb:" + verb;
      model_.ensure_node(pattern_node, NodeType::CONCEPT,
                         "cross-command verb: " + verb);
      model_.mark_verified(pattern_node);

      // Link all commands that share this verb
      for (const auto &cmd : cmds) {
        model_.add_edge(cmd, pattern_node, "shares_verb", ProvenanceType::PATTERN_INFERRED);
      }

      spdlog::info(
          "KnowledgeAcquisitionManager: cross-command pattern: {} commands "
          "share verb '{}'",
          cmds.size(), verb);
    }
  }

  // Find objects shared by multiple commands
  size_t shared_obj_count = 0;
  for (const auto &[obj, cmds] : object_to_commands_) {
    if (cmds.size() >= 2) {
      shared_obj_count++;

      // Create or update a meta-node
      std::string pattern_node = "pattern:object:" + obj;
      model_.ensure_node(pattern_node, NodeType::CONCEPT,
                         "cross-command object: " + obj);
      model_.mark_verified(pattern_node);

      for (const auto &cmd : cmds) {
        model_.add_edge(cmd, pattern_node, "shares_object", ProvenanceType::PATTERN_INFERRED);
      }
    }
  }

  stats_.total_cross_patterns = shared_verb_count + shared_obj_count;

  spdlog::info(
      "KnowledgeAcquisitionManager: learned {} cross-command patterns ({} "
      "verbs, {} objects)",
      stats_.total_cross_patterns, shared_verb_count, shared_obj_count);
}

std::vector<std::pair<std::string, int>>
KnowledgeAcquisitionManager::verb_frequencies() const {
  std::vector<std::pair<std::string, int>> result;
  for (const auto &[verb, cmds] : verb_to_commands_) {
    result.emplace_back(verb, cmds.size());
  }
  std::sort(result.begin(), result.end(),
            [](const auto &a, const auto &b) { return a.second > b.second; });
  return result;
}

std::vector<std::string>
KnowledgeAcquisitionManager::commands_for_verb(const std::string &verb) const {
  auto it = verb_to_commands_.find(verb);
  if (it != verb_to_commands_.end())
    return it->second;
  return {};
}

std::vector<std::string>
KnowledgeAcquisitionManager::commands_for_object(const std::string &obj) const {
  auto it = object_to_commands_.find(obj);
  if (it != object_to_commands_.end())
    return it->second;
  return {};
}

// ===================================================================
// Auto-Retry Value Inference
// ===================================================================

std::string
KnowledgeAcquisitionManager::param_key(const std::string &arg_name,
                                       const std::string &command) const {
  return command + ":" + arg_name;
}

KnowledgeAcquisitionManager::InferredValue
KnowledgeAcquisitionManager::infer_parameter_value(
    const std::string &arg_name, const std::string &command) const {

  // Check if we have learned values for this parameter
  std::string key = param_key(arg_name, command);
  auto it = param_records_.find(key);
  if (it != param_records_.end() && !it->second.empty()) {
    // Find the value with highest confidence
    const ParamRecord *best = nullptr;
    for (const auto &rec : it->second) {
      if (!best || rec.confidence() > best->confidence()) {
        best = &rec;
      }
    }
    if (best && best->confidence() > 0.5) {
      InferredValue iv;
      iv.value = best->value;
      iv.confidence = best->confidence();
      iv.reasoning = "Learned from " + std::to_string(best->successes) +
                     " successful experiment(s)";
      // Determine type from value
      if (best->value.find('/') != std::string::npos) {
        iv.type = "file";
      } else if (!best->value.empty() && std::isdigit(best->value[0])) {
        iv.type = "numeric";
      } else {
        iv.type = "string";
      }
      return iv;
    }
  }

  // Fall back to heuristics based on argument name
  InferredValue iv;
  std::string arg_upper = arg_name;
  std::transform(arg_upper.begin(), arg_upper.end(), arg_upper.begin(),
                 ::toupper);

  // Clean angle brackets
  arg_upper.erase(std::remove(arg_upper.begin(), arg_upper.end(), '<'),
                  arg_upper.end());
  arg_upper.erase(std::remove(arg_upper.begin(), arg_upper.end(), '>'),
                  arg_upper.end());
  arg_upper.erase(std::remove(arg_upper.begin(), arg_upper.end(), '='),
                  arg_upper.end());

  if (arg_upper.find("FILE") != std::string::npos ||
      arg_upper.find("PATH") != std::string::npos) {
    iv.value = "/tmp/neaigon_testfile";
    iv.type = "file";
    iv.confidence = 0.6;
    iv.reasoning = "Argument name suggests a file path";
  } else if (arg_upper.find("DIR") != std::string::npos) {
    iv.value = "/tmp/neaigon_testdir";
    iv.type = "directory";
    iv.confidence = 0.6;
    iv.reasoning = "Argument name suggests a directory path";
  } else if (arg_upper.find("NUMBER") != std::string::npos ||
             arg_upper.find("COUNT") != std::string::npos || arg_upper == "N" ||
             arg_upper.find("SIZE") != std::string::npos ||
             arg_upper.find("PORT") != std::string::npos) {
    iv.value = "5";
    iv.type = "numeric";
    iv.confidence = 0.5;
    iv.reasoning = "Argument name suggests a numeric value";
  } else if (arg_upper.find("PATTERN") != std::string::npos ||
             arg_upper.find("TEXT") != std::string::npos ||
             arg_upper.find("STRING") != std::string::npos ||
             arg_upper.find("NAME") != std::string::npos) {
    iv.value = "test";
    iv.type = "string";
    iv.confidence = 0.4;
    iv.reasoning = "Argument name suggests a text string";
  } else if (arg_upper.find("MODE") != std::string::npos ||
             arg_upper.find("FORMAT") != std::string::npos ||
             arg_upper.find("TYPE") != std::string::npos) {
    iv.value = "default";
    iv.type = "string";
    iv.confidence = 0.3;
    iv.reasoning = "Argument name suggests a mode/format selection";
  } else if (arg_upper.find("CMD") != std::string::npos ||
             arg_upper.find("COMMAND") != std::string::npos) {
    iv.value = "echo hello";
    iv.type = "string";
    iv.confidence = 0.4;
    iv.reasoning = "Argument name suggests a command string";
  } else if (arg_upper.find("URL") != std::string::npos ||
             arg_upper.find("HOST") != std::string::npos) {
    iv.value = "http://localhost";
    iv.type = "string";
    iv.confidence = 0.4;
    iv.reasoning = "Argument name suggests a URL or host";
  } else if (!arg_upper.empty() && arg_upper[0] == '-') {
    iv.value = arg_upper;
    iv.type = "flag";
    iv.confidence = 0.7;
    iv.reasoning = "Argument is a flag/option itself";
  } else {
    iv.value = "/tmp/neaigon_test_default";
    iv.type = "string";
    iv.confidence = 0.2;
    iv.reasoning = "Unknown argument type, using default";
  }

  stats_.total_inferred_params++;
  return iv;
}

void KnowledgeAcquisitionManager::learn_parameter_value(
    const std::string &arg_name, const std::string &command,
    const std::string &value, bool success) {

  std::string key = param_key(arg_name, command);
  auto &records = param_records_[key];

  // Find or create a record for this value
  bool found = false;
  for (auto &rec : records) {
    if (rec.value == value) {
      if (success)
        rec.successes++;
      else
        rec.failures++;
      found = true;
      break;
    }
  }

  if (!found) {
    ParamRecord rec;
    rec.value = value;
    if (success)
      rec.successes = 1;
    else
      rec.failures = 1;
    records.push_back(rec);
  }

  spdlog::debug("KnowledgeAcquisitionManager: learned param {}='{}' (succ={}) "
                "for '{}'",
                arg_name, value, success, command);
}

// ===================================================================
// Stats
// ===================================================================

KnowledgeAcquisitionManager::AcquisitionStats
KnowledgeAcquisitionManager::get_stats() const {
  return stats_;
}

void KnowledgeAcquisitionManager::print_stats() const {
  spdlog::info("=== KnowledgeAcquisitionManager ===");
  spdlog::info("Sources processed: {}", stats_.total_sources_processed);
  spdlog::info("Claims extracted: {}", stats_.total_claims_extracted);
  spdlog::info("Claims verified: {}", stats_.total_claims_verified);
  spdlog::info("Semantic concepts: {}", stats_.total_semantic_concepts);
  spdlog::info("Tokens classified: {}", stats_.total_tokens_classified);
  spdlog::info("Cross-command patterns: {}", stats_.total_cross_patterns);
  spdlog::info("Inferred parameters: {}", stats_.total_inferred_params);

  // Print top verbs
  auto verbs = verb_frequencies();
  if (!verbs.empty()) {
    spdlog::info("Top verbs:");
    for (size_t i = 0; i < std::min(size_t(10), verbs.size()); ++i) {
      spdlog::info("  {}: {} commands", verbs[i].first, verbs[i].second);
    }
  }

  // Print parameter inference accuracy summary
  if (!param_records_.empty()) {
    spdlog::info("Learned parameter values: {} types", param_records_.size());
    for (const auto &[key, records] : param_records_) {
      if (!records.empty()) {
        const auto &best = records.front();
        spdlog::info("  {} -> '{}' (confidence={:.1f}%)", key, best.value,
                     best.confidence() * 100.0);
      }
    }
  }

  // Print extension classification accuracy
  spdlog::info("Extension classification accuracy: {:.1f}%",
               clusterer_.extension_accuracy() * 100.0);
}

} // namespace neaigon