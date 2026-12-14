#include "learning/sdk_explorer.hpp"
#include <algorithm>
#include <cstdlib>
#include <filesystem>
#include <fstream>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

SDKExplorer::SDKExplorer(CausalModel &model, ExperimentQueue &exp_queue)
    : model_(model), exp_queue_(exp_queue) {
  spdlog::info("SDKExplorer created");
}

bool SDKExplorer::is_known_function(const std::string &name) const {
  return model_.has_node(name) || model_.has_node("py:" + name) ||
         model_.has_node("cpp:" + name) || model_.has_node("rs:" + name) ||
         model_.has_node("js:" + name);
}

std::vector<SDKExplorer::FunctionDecl>
SDKExplorer::parse_header_functions(const std::string &header_path) {
  std::vector<FunctionDecl> results;
  std::ifstream file(header_path);
  if (!file.is_open())
    return results;

  std::stringstream buffer;
  buffer << file.rdbuf();
  std::string content = buffer.str();

  // Match function declarations: return_type function_name(params);
  std::regex func_re(
      R"(([\w:]+)\s+(\w+)\s*\(([^)]*)\)\s*(?:const|override|final|noexcept)?\s*;)");
  auto begin = std::sregex_iterator(content.begin(), content.end(), func_re);
  auto end = std::sregex_iterator();

  for (auto it = begin; it != end; ++it) {
    FunctionDecl decl;
    decl.name = (*it)[2].str();
    decl.signature = (*it)[0].str();
    decl.header = header_path;
    decl.language = "cpp";
    decl.estimated_difficulty = std::min(5, (int)(decl.name.size() / 5) + 1);
    results.push_back(std::move(decl));
  }

  return results;
}

void SDKExplorer::scan_cpp_headers(const std::string &path,
                                   std::vector<FunctionDecl> &results,
                                   int depth) {
  // Hard cap: don't scan deeper than 4 directory levels from base
  // and don't collect more than 2000 functions per scan pass
  if (depth > 4 || results.size() >= 2000)
    return;
  try {
    for (const auto &entry : std::filesystem::directory_iterator(path)) {
      if (results.size() >= 2000)
        return;
      if (entry.is_regular_file()) {
        std::string ext = entry.path().extension().string();
        if (ext == ".h" || ext == ".hpp" || ext == ".hh") {
          auto funcs = parse_header_functions(entry.path().string());
          for (auto &f : funcs) {
            if (!is_known_function(f.name)) {
              results.push_back(std::move(f));
              if (results.size() >= 2000)
                return;
            }
          }
        }
      } else if (entry.is_directory()) {
        scan_cpp_headers(entry.path().string(), results, depth + 1);
      }
    }
  } catch (const std::exception &e) {
    spdlog::debug("SDKExplorer: scan error in '{}': {}", path, e.what());
  }
}

std::vector<std::string> SDKExplorer::explore_cpp_stdlib() {
  std::vector<std::string> discovered;
  // Only do the expensive full filesystem scan once per session.
  // Subsequent calls (cc%10 in cognitive_loop) will just return empty
  // since already-discovered functions will be handled by pending_functions().
  if (cpp_stdlib_scanned_) {
    return discovered;
  }
  cpp_stdlib_scanned_ = true;

  // Scan only the actual C++ standard library directories (not all of
  // /usr/include which spans every system package installed).
  std::vector<std::string> paths = {
      "/usr/include/c++",       // GCC libstdc++
      "/usr/local/include/c++", // custom/alt gcc install
  };

  for (const auto &base : paths) {
    std::vector<FunctionDecl> results;
    scan_cpp_headers(base, results);
    for (auto &decl : results) {
      if (!is_known_function(decl.name)) {
        discovered.push_back("cpp:" + decl.name);
        pending_decls_.push_back(std::move(decl));
        discovered_functions_.push_back("cpp:" + decl.name);
      }
    }
  }

  spdlog::info("SDKExplorer: discovered {} C++ functions (scanned '{}')",
               discovered.size(), paths.empty() ? "" : paths[0]);
  return discovered;
}

std::vector<std::string> SDKExplorer::explore_python_stdlib() {
  std::vector<std::string> discovered;
  // Use Python introspection to list stdlib modules
  std::string cmd = "python3 -c \"import sys; print(' "
                    "'.join(sys.builtin_module_names))\" 2>/dev/null";
  FILE *fp = popen(cmd.c_str(), "r");
  if (!fp)
    return discovered;

  char buf[4096];
  std::string result;
  while (fgets(buf, sizeof(buf), fp))
    result += buf;
  pclose(fp);

  // Parse module names and add key functions from common modules
  std::regex word_re(R"(\w+)");
  auto begin = std::sregex_iterator(result.begin(), result.end(), word_re);
  auto end = std::sregex_iterator();

  std::vector<std::string> modules;
  for (auto it = begin; it != end; ++it)
    modules.push_back((*it)[0].str());

  // Known functions from common modules that are worth exploring
  std::vector<std::pair<std::string, std::string>> worth_exploring = {
      {"os.path", "join"},      {"os.path", "exists"},
      {"os", "getenv"},         {"sys", "argv"},
      {"sys", "exit"},          {"re", "search"},
      {"re", "match"},          {"json", "dumps"},
      {"json", "loads"},        {"math", "sqrt"},
      {"math", "sin"},          {"math", "cos"},
      {"datetime", "datetime"}, {"collections", "defaultdict"},
      {"itertools", "chain"}};

  for (const auto &[mod, func] : worth_exploring) {
    std::string full_name = "py:" + mod + "." + func;
    if (!is_known_function(full_name)) {
      discovered.push_back(full_name);
      discovered_functions_.push_back(full_name);
      FunctionDecl decl;
      decl.name = func;
      decl.signature = mod + "." + func + "(...)";
      decl.language = "python";
      decl.estimated_difficulty = 2;
      pending_decls_.push_back(std::move(decl));
    }
  }

  spdlog::info("SDKExplorer: discovered {} Python functions",
               discovered.size());
  return discovered;
}

std::vector<std::string> SDKExplorer::explore_rust_stdlib() {
  std::vector<std::string> discovered;
  // Try to find Rust stdlib path
  std::string cmd = "rustc --print sysroot 2>/dev/null";
  FILE *fp = popen(cmd.c_str(), "r");
  if (!fp)
    return discovered;

  char buf[256];
  std::string sysroot;
  if (fgets(buf, sizeof(buf), fp))
    sysroot = buf;
  pclose(fp);
  sysroot.erase(std::remove(sysroot.begin(), sysroot.end(), '\n'),
                sysroot.end());

  if (sysroot.empty())
    return discovered;

  std::string stdlib_path = sysroot + "/lib/rustlib/src/rust/library/std/src";
  try {
    for (const auto &entry : std::filesystem::directory_iterator(stdlib_path)) {
      if (entry.is_regular_file() && entry.path().extension() == ".rs") {
        std::ifstream file(entry.path());
        std::stringstream ss;
        ss << file.rdbuf();
        std::string content = ss.str();

        std::regex func_re(
            R"(pub\s+fn\s+(\w+)\s*\(([^)]*)\)\s*(?:->\s*(\w+))?)");
        auto begin =
            std::sregex_iterator(content.begin(), content.end(), func_re);
        auto end = std::sregex_iterator();

        for (auto it = begin; it != end; ++it) {
          std::string name = (*it)[1].str();
          std::string full_name = "rs:std::" + name;
          if (!is_known_function(full_name) && name.size() < 30) {
            discovered.push_back(full_name);
            discovered_functions_.push_back(full_name);
            FunctionDecl decl;
            decl.name = name;
            decl.signature = "std::" + name + "(...)";
            decl.language = "rust";
            decl.estimated_difficulty = 2;
            pending_decls_.push_back(std::move(decl));
          }
        }
      }
    }
  } catch (const std::exception &e) {
    spdlog::debug("SDKExplorer: Rust stdlib scan error: {}", e.what());
  }

  spdlog::info("SDKExplorer: discovered {} Rust functions", discovered.size());
  return discovered;
}

std::vector<std::string> SDKExplorer::explore_node_stdlib() {
  std::vector<std::string> discovered;
  // Check Node.js global objects and built-in modules
  std::string cmd =
      "node -e \"console.log(Object.keys(global).join(' '))\" 2>/dev/null";
  FILE *fp = popen(cmd.c_str(), "r");
  if (!fp)
    return discovered;

  char buf[4096];
  std::string result;
  while (fgets(buf, sizeof(buf), fp))
    result += buf;
  pclose(fp);

  std::regex word_re(R"(\w+)");
  auto begin = std::sregex_iterator(result.begin(), result.end(), word_re);
  auto end = std::sregex_iterator();

  for (auto it = begin; it != end; ++it) {
    std::string name = (*it)[0].str();
    std::string full_name = "js:global." + name;
    if (!is_known_function(full_name) && name.size() < 30) {
      discovered.push_back(full_name);
      discovered_functions_.push_back(full_name);
      FunctionDecl decl;
      decl.name = name;
      decl.signature = "global." + name;
      decl.language = "js";
      decl.estimated_difficulty = 1;
      pending_decls_.push_back(std::move(decl));
    }
  }

  spdlog::info("SDKExplorer: discovered {} Node.js globals", discovered.size());
  return discovered;
}

void SDKExplorer::explore_all() {
  spdlog::info("SDKExplorer: exploring all SDKs...");
  explore_cpp_stdlib();
  explore_python_stdlib();
  explore_rust_stdlib();
  explore_node_stdlib();
  stats_.total_functions_discovered = discovered_functions_.size();
  spdlog::info("SDKExplorer: total discovered: {} functions",
               stats_.total_functions_discovered);
}

std::vector<std::string> SDKExplorer::pending_functions() const {
  std::vector<std::string> pending;
  for (const auto &func : discovered_functions_) {
    if (!queued_functions_.count(func)) {
      pending.push_back(func);
    }
  }
  return pending;
}

void SDKExplorer::mark_learned(const std::string &function_name) {
  if (std::find(learned_functions_.begin(), learned_functions_.end(),
                function_name) == learned_functions_.end()) {
    learned_functions_.push_back(function_name);
    stats_.functions_learned = learned_functions_.size();
  }
}

void SDKExplorer::queue_function_experiment(const std::string &function_name,
                                            const std::string &language) {
  queued_functions_.insert(function_name);

  Experiment exp;
  exp.id = "sdk:" + function_name;
  exp.description = "Learn function: " + function_name;

  if (language == "python") {
    exp.option_action.command = "python3";
    exp.option_action.args = {"-c",
                              "print(" + function_name.substr(3) + ".__doc__)"};
  } else if (language == "cpp") {
    exp.option_action.command = "g++";
    exp.option_action.args = {"-std=c++17", "-x", "c++", "-",
                              "// " + function_name};
  } else if (language == "rust") {
    exp.option_action.command = "cargo";
    auto fn = function_name.substr(3);
    exp.option_action.args = {"new", "--name", fn,
                              "/tmp/neaigon_rust_sdk_" + fn};
  } else if (language == "js") {
    exp.option_action.command = "node";
    exp.option_action.args = {"-e",
                              "console.log(typeof " + function_name + ")"};
  }

  exp.priority = 5; // Medium priority
  exp_queue_.enqueue(std::move(exp));
  stats_.functions_queued++;
}

} // namespace neaigon