#include "knowledge/semantic_extractor.hpp"
#include <algorithm>
#include <cctype>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

SemanticExtractor::SemanticExtractor() { init_patterns(); }

void SemanticExtractor::init_patterns() {
  patterns_.push_back(
      {"list.*(file|directory|content|process)", "list", "content"});
  patterns_.push_back({"show.*(file|info|status|version)", "show", "info"});
  patterns_.push_back({"display.*(file|info)", "display", "info"});
  patterns_.push_back({"print.*(line|word|byte|count)", "print", "output"});
  patterns_.push_back({"create.*(file|directory|link)", "create", "file"});
  patterns_.push_back({"delete.*(file|directory|line)", "delete", "file"});
  patterns_.push_back({"remove.*(file|directory|line)", "remove", "file"});
  patterns_.push_back({"add.*(line|file|user)", "add", "line"});
  patterns_.push_back({"find.*(file|pattern|text|string)", "find", "pattern"});
  patterns_.push_back({"search.*(file|pattern|text)", "search", "pattern"});
  patterns_.push_back({"sort.*(line|field)", "sort", "lines"});
  patterns_.push_back({"count.*(line|word|byte|char)", "count", "lines"});
  patterns_.push_back({"filter.*(line|output)", "filter", "lines"});
  patterns_.push_back({"format.*(output|text|line)", "format", "output"});
  patterns_.push_back({"change.*(file|dir|permission)", "change", "file"});
  patterns_.push_back({"convert.*(file|format)", "convert", "file"});
  patterns_.push_back({"enable.*(option|feature)", "enable", "option"});
  patterns_.push_back({"disable.*(option|feature)", "disable", "option"});
  patterns_.push_back({"output.*(file|line|result)", "output", "result"});
  patterns_.push_back({"send.*(file|request|data)", "send", "data"});
  patterns_.push_back({"read.*(file|data|input)", "read", "file"});
  patterns_.push_back({"write.*(file|data|output)", "write", "file"});
  patterns_.push_back({"copy.*(file|directory)", "copy", "file"});
  patterns_.push_back({"move.*(file|directory)", "move", "file"});
  patterns_.push_back({"rename.*(file)", "rename", "file"});
  patterns_.push_back({"install.*(package|tool|app)", "install", "package"});
  patterns_.push_back({"build.*(project|code|app)", "build", "project"});
  patterns_.push_back({"run.*(command|script|test)", "run", "command"});
  patterns_.push_back({"start.*(service|process|app)", "start", "service"});
  patterns_.push_back({"stop.*(service|process)", "stop", "service"});
  patterns_.push_back({"check.*(file|status|syntax)", "check", "status"});
  patterns_.push_back({"validate.*(file|config|input)", "validate", "file"});
  patterns_.push_back({"test.*(file|connection|feature)", "test", "function"});
  patterns_.push_back({"set.*(value|option|param)", "set", "value"});
  patterns_.push_back({"get.*(value|info|status)", "get", "value"});
  patterns_.push_back({"extract.*(file|data|archive)", "extract", "file"});
  patterns_.push_back({"compress.*(file|data|archive)", "compress", "file"});
  patterns_.push_back({"update.*(package|file|config)", "update", "package"});
  patterns_.push_back({"upgrade.*(package|system)", "upgrade", "package"});
  patterns_.push_back({"restart.*(service|process)", "restart", "service"});
  patterns_.push_back({"status.*(service|process|job)", "status", "service"});
  patterns_.push_back({"sort.*(element|item|array)", "sort", "elements"});
  patterns_.push_back({"find.*(element|item|value)", "find", "element"});
  patterns_.push_back({"split.*(string|text|line)", "split", "string"});
  patterns_.push_back({"join.*(string|list|array)", "join", "strings"});
  patterns_.push_back({"strip.*(string|whitespace)", "strip", "string"});
  patterns_.push_back({"replace.*(string|char|text)", "replace", "string"});
  patterns_.push_back({"map.*(function|element)", "map", "elements"});
  patterns_.push_back({"filter.*(element|item)", "filter", "elements"});
  patterns_.push_back({"reduce.*(element|item|array)", "reduce", "elements"});
  spdlog::info("SemanticExtractor: initialized with {} patterns",
               patterns_.size());
}

std::string SemanticExtractor::normalize_verb(const std::string &word) const {
  std::string lower = word;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  static const std::unordered_map<std::string, std::string> verb_map = {
      {"lists", "list"},      {"listed", "list"},     {"listing", "list"},
      {"shows", "show"},      {"showed", "show"},     {"showing", "show"},
      {"creates", "create"},  {"created", "create"},  {"creating", "create"},
      {"deletes", "delete"},  {"deleted", "delete"},  {"deleting", "delete"},
      {"removes", "remove"},  {"removed", "remove"},  {"removing", "remove"},
      {"adds", "add"},        {"added", "add"},       {"adding", "add"},
      {"finds", "find"},      {"found", "find"},      {"finding", "find"},
      {"searches", "search"}, {"searched", "search"}, {"searching", "search"},
      {"sorts", "sort"},      {"sorted", "sort"},     {"sorting", "sort"},
      {"copies", "copy"},     {"copied", "copy"},     {"copying", "copy"},
      {"moves", "move"},      {"moved", "move"},      {"moving", "move"},
      {"runs", "run"},        {"ran", "run"},         {"running", "run"},
      {"sets", "set"},        {"setting", "set"},     {"gets", "get"},
      {"getting", "get"},     {"prints", "print"},    {"printed", "print"},
      {"printing", "print"},  {"writes", "write"},    {"wrote", "write"},
      {"writing", "write"},   {"reads", "read"},      {"reading", "read"},
  };
  auto it = verb_map.find(lower);
  if (it != verb_map.end())
    return it->second;
  return lower;
}

SemanticExtractor::VerbObject
SemanticExtractor::match_patterns(const std::string &description) const {
  std::string lower_desc = description;
  std::transform(lower_desc.begin(), lower_desc.end(), lower_desc.begin(),
                 ::tolower);
  for (const auto &p : patterns_) {
    std::regex re(p.regex_str, std::regex::icase);
    std::smatch m;
    if (std::regex_search(lower_desc, m, re)) {
      VerbObject vo;
      vo.verb = p.verb;
      if (m.size() > 1 && m[1].matched) {
        vo.object = m[1].str();
      } else {
        vo.object = p.object_hint;
      }
      vo.confidence = 0.7 + (0.3 * (1.0 - 1.0 / (1.0 + verb_freq_[p.verb])));
      if (vo.confidence > 1.0)
        vo.confidence = 1.0;
      return vo;
    }
  }
  VerbObject empty;
  empty.confidence = 0.0;
  return empty;
}

SemanticExtractor::VerbObject
SemanticExtractor::fallback_extract(const std::string &description) const {
  VerbObject vo;
  std::string lower = description;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  std::regex first_word_re(R"(^(\w+))");
  std::smatch m;
  if (std::regex_search(lower, m, first_word_re)) {
    vo.verb = normalize_verb(m[1].str());
    vo.confidence = 0.25;
  }
  std::regex caps_re(R"(\b([A-Z][A-Z_]{2,})\b)");
  if (std::regex_search(description, m, caps_re)) {
    vo.object = m[1].str();
    vo.confidence = std::max(vo.confidence, 0.4);
  }
  std::regex obj_re(
      R"(\b(file|directory|line|word|byte|char|string|text|number|output|value|name|path|permission|owner|group|size|time|version|process|service|port|config|option)\b)");
  if (std::regex_search(lower, m, obj_re)) {
    vo.object = m[1].str();
    vo.confidence = std::max(vo.confidence, 0.35);
  }
  return vo;
}

SemanticExtractor::VerbObject
SemanticExtractor::extract(const std::string &description) const {
  VerbObject result = match_patterns(description);
  if (result.confidence >= 0.5) {
    verb_freq_[result.verb]++;
    return result;
  }
  result = fallback_extract(description);
  if (!result.verb.empty()) {
    verb_freq_[result.verb]++;
  }
  return result;
}

std::vector<SemanticExtractor::VerbObject>
SemanticExtractor::extract_from_doc(const CommandDoc &doc) const {
  std::vector<VerbObject> extractions;
  if (!doc.description.empty()) {
    auto vo = extract(doc.description);
    if (!vo.verb.empty())
      extractions.push_back(vo);
  }
  for (const auto &opt : doc.options) {
    std::string combined = opt.short_opt + " " + opt.long_opt + " " +
                           opt.arg_name + " " + opt.description;
    auto vo = extract(combined);
    if (!vo.verb.empty()) {
      vo.object = vo.object + ":" +
                  (!opt.long_opt.empty() ? opt.long_opt : opt.short_opt);
      extractions.push_back(vo);
    }
  }
  return extractions;
}

void SemanticExtractor::learn_into_graph(
    CausalModel &model, const std::string &command,
    const std::vector<VerbObject> &extractions) {
  std::set<std::string> verbs_seen;
  std::set<std::string> objects_seen;
  for (const auto &vo : extractions) {
    if (!vo.verb.empty() && verbs_seen.find(vo.verb) == verbs_seen.end()) {
      verbs_seen.insert(vo.verb);
      std::string verb_node = "verb:" + vo.verb;
      model.ensure_node(verb_node, NodeType::CONCEPT, "verb: " + vo.verb);
      model.add_edge(verb_node, command, "satisfied_by", ProvenanceType::PATTERN_INFERRED);
      model.add_edge(command, verb_node, "does", ProvenanceType::PATTERN_INFERRED);
    }
    if (!vo.object.empty() &&
        objects_seen.find(vo.object) == objects_seen.end()) {
      objects_seen.insert(vo.object);
      std::string obj = vo.object;
      auto colon_pos = obj.find(':');
      if (colon_pos != std::string::npos)
        obj = obj.substr(0, colon_pos);
      if (!obj.empty()) {
        std::string obj_node = "object:" + obj;
        model.ensure_node(obj_node, NodeType::CONCEPT, "object: " + obj);
        model.add_edge(command, obj_node, "acts_on", ProvenanceType::PATTERN_INFERRED);
        if (!vo.verb.empty()) {
          model.add_edge("verb:" + vo.verb, obj_node, "acts_on", ProvenanceType::PATTERN_INFERRED);
        }
      }
    }
  }
  spdlog::info("SemanticExtractor: learned {} verbs and {} objects for '{}'",
               verbs_seen.size(), objects_seen.size(), command);
}

std::vector<std::string> SemanticExtractor::known_verbs() const {
  std::vector<std::string> verbs;
  for (const auto &p : patterns_) {
    if (std::find(verbs.begin(), verbs.end(), p.verb) == verbs.end())
      verbs.push_back(p.verb);
  }
  return verbs;
}

std::vector<std::string> SemanticExtractor::known_objects() const {
  std::vector<std::string> objects;
  std::set<std::string> seen;
  for (const auto &p : patterns_) {
    if (seen.find(p.object_hint) == seen.end()) {
      seen.insert(p.object_hint);
      objects.push_back(p.object_hint);
    }
  }
  return objects;
}

void SemanticExtractor::add_pattern(const std::string &regex_pattern,
                                    const std::string &verb,
                                    const std::string &object_hint) {
  patterns_.push_back({regex_pattern, verb, object_hint});
  spdlog::info("SemanticExtractor: added pattern '{}' -> {} / {}",
               regex_pattern, verb, object_hint);
}

SemanticExtractor::VerbObject
SemanticExtractor::extract_from_claim(const DocClaim &claim) const {
  VerbObject vo;
  if (!claim.action.empty()) {
    vo.verb = claim.action;
    vo.confidence = 0.5;
  }
  if (!claim.object.empty()) {
    vo.object = claim.object;
    vo.confidence = 0.5;
  }
  if (vo.verb.empty() && !claim.predicate.empty())
    vo = extract(claim.predicate);
  return vo;
}

// ===================================================================
// BehaviouralClusterer
// ===================================================================

BehaviouralClusterer::BehaviouralClusterer() { init_ext_mappings(); }

void BehaviouralClusterer::init_ext_mappings() {
  ext_mappings_ = {
      {".txt", BehaviourClass::TEXT_FILE},
      {".md", BehaviourClass::TEXT_FILE},
      {".rst", BehaviourClass::TEXT_FILE},
      {".json", BehaviourClass::CONFIG_FILE},
      {".yaml", BehaviourClass::CONFIG_FILE},
      {".yml", BehaviourClass::CONFIG_FILE},
      {".xml", BehaviourClass::CONFIG_FILE},
      {".html", BehaviourClass::TEXT_FILE},
      {".css", BehaviourClass::SOURCE_CODE},
      {".js", BehaviourClass::SOURCE_CODE},
      {".py", BehaviourClass::SOURCE_CODE},
      {".cpp", BehaviourClass::SOURCE_CODE},
      {".c", BehaviourClass::SOURCE_CODE},
      {".h", BehaviourClass::SOURCE_CODE},
      {".hpp", BehaviourClass::SOURCE_CODE},
      {".java", BehaviourClass::SOURCE_CODE},
      {".rs", BehaviourClass::SOURCE_CODE},
      {".go", BehaviourClass::SOURCE_CODE},
      {".sh", BehaviourClass::EXECUTABLE},
      {".bash", BehaviourClass::EXECUTABLE},
      {".conf", BehaviourClass::CONFIG_FILE},
      {".cfg", BehaviourClass::CONFIG_FILE},
      {".ini", BehaviourClass::CONFIG_FILE},
      {".log", BehaviourClass::LOG_FILE},
      {".csv", BehaviourClass::CONFIG_FILE},
      {".tsv", BehaviourClass::CONFIG_FILE},
      {".gz", BehaviourClass::COMPRESSED_FILE},
      {".zip", BehaviourClass::COMPRESSED_FILE},
      {".tar", BehaviourClass::COMPRESSED_FILE},
      {".bz2", BehaviourClass::COMPRESSED_FILE},
      {".tmp", BehaviourClass::TEMP_FILE},
      {".temp", BehaviourClass::TEMP_FILE},
      {".o", BehaviourClass::BINARY_FILE},
      {".so", BehaviourClass::BINARY_FILE},
      {".dll", BehaviourClass::BINARY_FILE},
      {".exe", BehaviourClass::EXECUTABLE},
      {".bin", BehaviourClass::BINARY_FILE},
  };
}

BehaviouralClusterer::BehaviourClass
BehaviouralClusterer::classify_by_extension(const std::string &token) const {
  std::string lower = token;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  for (const auto &m : ext_mappings_) {
    if (lower.size() >= m.ext.size() &&
        lower.substr(lower.size() - m.ext.size()) == m.ext)
      return m.cls;
  }
  return BehaviourClass::UNKNOWN;
}

BehaviouralClusterer::BehaviouralSignature
BehaviouralClusterer::probe_token(const std::string &token) {
  auto it = cache_.find(token);
  if (it != cache_.end())
    return it->second;
  BehaviouralSignature sig;
  sig.extension_hint = token;
  auto dot_pos = token.rfind('.');
  if (dot_pos != std::string::npos) {
    sig.extension_hint = token.substr(dot_pos);
  } else {
    sig.extension_hint = "";
  }
  sig.primary_class = classify_by_extension(token);
  sig.confidence = 0.3;
  // URL detection (most specific first - before extension check since URL may
  // contain dots)
  if (token.find("://") != std::string::npos) {
    sig.primary_class = BehaviourClass::URL;
    sig.confidence = 0.8;
    sig.is_readable = true;
    cache_[token] = sig;
    return sig;
  }
  std::regex email_re(R"(^[^\s@]+@[^\s@]+\.[^\s@]+$)");
  if (std::regex_match(token, email_re)) {
    sig.primary_class = BehaviourClass::EMAIL;
    sig.confidence = 0.8;
    cache_[token] = sig;
    return sig;
  }
  std::regex num_re(R"(^-?\d+(\.\d+)?$)");
  if (std::regex_match(token, num_re)) {
    sig.primary_class = BehaviourClass::NUMERIC_VALUE;
    sig.confidence = 0.9;
    cache_[token] = sig;
    return sig;
  }
  if (token.size() > 1 && token[0] == '-') {
    sig.primary_class = BehaviourClass::FLAG_OPTION;
    sig.confidence = 0.9;
  }
  if (token.find('/') != std::string::npos ||
      token.find('\\') != std::string::npos) {
    sig.primary_class = BehaviourClass::PATH_COMPONENT;
    sig.confidence = 0.7;
  }
  cache_[token] = sig;
  return sig;
}

void BehaviouralClusterer::learn_token(CausalModel &model,
                                       const std::string &token,
                                       const BehaviouralSignature &sig,
                                       const std::string &source_command) {
  std::string token_node = "token:" + token;
  NodeType nt = behaviour_to_node_type(sig.primary_class);
  model.ensure_node(token_node, nt, token);
  model.add_edge(source_command, token_node, "outputs", ProvenanceType::PATTERN_INFERRED);
  switch (sig.primary_class) {
  case BehaviourClass::REGULAR_FILE:
  case BehaviourClass::TEXT_FILE:
  case BehaviourClass::BINARY_FILE:
  case BehaviourClass::SOURCE_CODE:
  case BehaviourClass::CONFIG_FILE:
  case BehaviourClass::LOG_FILE:
  case BehaviourClass::COMPRESSED_FILE:
    model.ensure_node("concept:file", NodeType::FILE, "file");
    model.add_edge(token_node, "concept:file", "is_a", ProvenanceType::PATTERN_INFERRED);
    break;
  case BehaviourClass::DIRECTORY:
    model.ensure_node("concept:directory", NodeType::DIRECTORY, "directory");
    model.add_edge(token_node, "concept:directory", "is_a", ProvenanceType::PATTERN_INFERRED);
    break;
  case BehaviourClass::EXECUTABLE:
    model.ensure_node("concept:executable", NodeType::ABSTRACT, "executable");
    model.add_edge(token_node, "concept:executable", "is_a", ProvenanceType::PATTERN_INFERRED);
    break;
  default:
    break;
  }
}

NodeType BehaviouralClusterer::behaviour_to_node_type(BehaviourClass bc) {
  switch (bc) {
  case BehaviourClass::REGULAR_FILE:
  case BehaviourClass::TEXT_FILE:
  case BehaviourClass::BINARY_FILE:
  case BehaviourClass::SOURCE_CODE:
  case BehaviourClass::CONFIG_FILE:
  case BehaviourClass::LOG_FILE:
  case BehaviourClass::TEMP_FILE:
  case BehaviourClass::COMPRESSED_FILE:
    return NodeType::FILE;
  case BehaviourClass::DIRECTORY:
    return NodeType::DIRECTORY;
  case BehaviourClass::EXECUTABLE:
    return NodeType::COMMAND;
  case BehaviourClass::URL:
  case BehaviourClass::EMAIL:
  case BehaviourClass::NUMERIC_VALUE:
  case BehaviourClass::FLAG_OPTION:
  case BehaviourClass::PATH_COMPONENT:
    return NodeType::ABSTRACT;
  default:
    return NodeType::UNKNOWN;
  }
}

std::string BehaviouralClusterer::behaviour_class_string(BehaviourClass bc) {
  switch (bc) {
  case BehaviourClass::UNKNOWN:
    return "unknown";
  case BehaviourClass::REGULAR_FILE:
    return "regular_file";
  case BehaviourClass::DIRECTORY:
    return "directory";
  case BehaviourClass::SYMLINK:
    return "symlink";
  case BehaviourClass::EXECUTABLE:
    return "executable";
  case BehaviourClass::TEXT_FILE:
    return "text_file";
  case BehaviourClass::BINARY_FILE:
    return "binary_file";
  case BehaviourClass::SOCKET:
    return "socket";
  case BehaviourClass::FIFO:
    return "fifo";
  case BehaviourClass::DEVICE:
    return "device";
  case BehaviourClass::COMPRESSED_FILE:
    return "compressed_file";
  case BehaviourClass::SOURCE_CODE:
    return "source_code";
  case BehaviourClass::CONFIG_FILE:
    return "config_file";
  case BehaviourClass::LOG_FILE:
    return "log_file";
  case BehaviourClass::TEMP_FILE:
    return "temp_file";
  case BehaviourClass::URL:
    return "url";
  case BehaviourClass::EMAIL:
    return "email";
  case BehaviourClass::PATH_COMPONENT:
    return "path_component";
  case BehaviourClass::COMMAND_NAME:
    return "command_name";
  case BehaviourClass::FLAG_OPTION:
    return "flag_option";
  case BehaviourClass::NUMERIC_VALUE:
    return "numeric_value";
  }
  return "unknown";
}

double BehaviouralClusterer::extension_accuracy() const {
  int total = 0, correct = 0;
  for (const auto &[ext, rec] : accuracy_records_) {
    total += rec.total;
    correct += rec.correct;
  }
  if (total == 0)
    return 1.0;
  return static_cast<double>(correct) / total;
}

} // namespace neaigon