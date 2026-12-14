#include "language_interface.hpp"
#include <algorithm>
#include <array>
#include <cctype>
#include <cerrno>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <memory>
#include <nlohmann/json.hpp>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>
#include <sys/select.h>
#include <sys/wait.h>
#include <thread>
#include <unistd.h>
#include <unordered_set>

namespace neaigon {

LanguageInterface::LanguageInterface() {
  spdlog::info("LanguageInterface created");
}

LanguageInterface::~LanguageInterface() = default;

bool LanguageInterface::check_ollama() {
  int pipefd[2];
  if (pipe(pipefd) < 0)
    return false;
  pid_t pid = fork();
  if (pid < 0) {
    close(pipefd[0]);
    close(pipefd[1]);
    return false;
  }
  if (pid == 0) {
    close(pipefd[0]);
    dup2(pipefd[1], STDOUT_FILENO);
    close(pipefd[1]);
    execlp("python3", "python3", "-c",
           "import urllib.request; "
           "print(urllib.request.urlopen('http://localhost:11434/api/tags', "
           "timeout=2).status)",
           nullptr);
    _exit(1);
  }
  close(pipefd[1]);
  std::array<char, 128> buf{};
  ssize_t n = read(pipefd[0], buf.data(), buf.size() - 1);
  int status;
  waitpid(pid, &status, 0);
  close(pipefd[0]);
  return (n > 0 && std::string(buf.data()).find("200") != std::string::npos);
}

void LanguageInterface::init(const std::string &model_path,
                             const std::string &llama_cli_path,
                             const std::string &ollama_model) {
  model_path_ = model_path;
  llama_cli_path_ = llama_cli_path;
  ollama_model_ = ollama_model;
  ready_ = check_ollama();
  if (ready_) {
    spdlog::info("LanguageInterface: ollama detected, using model '{}'",
                 ollama_model_);
  } else {
    spdlog::warn(
        "LanguageInterface: ollama not available, using heuristic fallback");
  }
}

std::string LanguageInterface::run_ollama(const std::string &prompt,
                                          int max_tokens, double temp) {
  if (!ready_)
    return "";

  // Use llm_bridge.py subprocess.
  // Write prompt to a temp file to avoid shell escaping issues with
  // newlines, quotes, and special characters in the prompt text.
  const char *src_dir = getenv("NEAGON_SRC_DIR");
  std::string bridge_path;
  if (src_dir) {
    bridge_path = std::string(src_dir) + "/llm_bridge.py";
  } else {
    // Try multiple locations: relative to build dir, relative to cwd
    const char *candidates[] = {"../src/llm_bridge.py", "src/llm_bridge.py",
                                "neaigon_cpp/src/llm_bridge.py"};
    bridge_path = candidates[0]; // default
    for (const char *p : candidates) {
      std::ifstream f(p);
      if (f.good()) {
        bridge_path = p;
        break;
      }
    }
  }

  // Write prompt to a temporary file
  std::string tmp_path =
      "/tmp/neaigon_prompt_" + std::to_string(time(nullptr)) + ".txt";
  {
    std::ofstream of(tmp_path);
    of << prompt;
  }

  int pipefd[2];
  if (pipe(pipefd) < 0) {
    spdlog::error("pipe() failed");
    std::remove(tmp_path.c_str());
    return "";
  }

  pid_t pid = fork();
  if (pid < 0) {
    close(pipefd[0]);
    close(pipefd[1]);
    std::remove(tmp_path.c_str());
    return "";
  }

  if (pid == 0) {
    close(pipefd[0]);
    dup2(pipefd[1], STDOUT_FILENO);
    close(pipefd[1]);

    std::string model_flag = "--model";
    std::string tokens_flag = "--max-tokens";
    std::string temp_flag = "--temp";

    // Pass prompt via --file argument to avoid shell escaping issues
    execlp("python3", "python3", bridge_path.c_str(), "--file",
           tmp_path.c_str(), model_flag.c_str(), ollama_model_.c_str(),
           tokens_flag.c_str(), std::to_string(max_tokens).c_str(),
           temp_flag.c_str(), std::to_string(temp).c_str(), (char *)nullptr);
    _exit(127);
  }

  close(pipefd[1]);
  std::string result;
  std::array<char, 4096> buffer{};
  auto start = time(nullptr);

  while (true) {
    fd_set rf;
    FD_ZERO(&rf);
    FD_SET(pipefd[0], &rf);
    struct timeval tv = {1, 0};
    if (time(nullptr) - start > 30) {
      kill(pid, SIGKILL);
      break;
    }
    int ret = select(pipefd[0] + 1, &rf, nullptr, nullptr, &tv);
    if (ret > 0) {
      ssize_t n = read(pipefd[0], buffer.data(), buffer.size() - 1);
      if (n > 0) {
        buffer[n] = '\0';
        result += buffer.data();
      } else {
        break;
      }
    }
  }

  int status;
  waitpid(pid, &status, 0);
  close(pipefd[0]);
  std::remove(tmp_path.c_str());

  // Parse JSON result from llm_bridge.py
  try {
    auto j = nlohmann::json::parse(result);
    std::string response = j.value("response", "");
    if (!response.empty()) {
      spdlog::debug("ollama returned {} bytes", response.size());
      return response;
    }
  } catch (...) {
  }

  result.erase(0, result.find_first_not_of(" \n\r\t"));
  result.erase(result.find_last_not_of(" \n\r\t") + 1);
  if (!result.empty())
    spdlog::debug("ollama returned {} bytes", result.size());
  return result;
}

std::string
LanguageInterface::build_parse_prompt(const std::string &user_text) const {
  std::ostringstream prompt;
  prompt << "You are a command parser. Given a user request, extract the ";
  prompt << "command and arguments. Output ONLY valid JSON, no explanations.\n";
  prompt << "Examples:\n";
  prompt << "User: \"list files in current directory\"\n";
  prompt << "Output: "
            "{\"type\":\"action\",\"tool\":\"ls\",\"parameters\":[\"-la\"],"
            "\"raw_text\":\"list files in current directory\"}\n";
  prompt << "User: \"show me all running processes\"\n";
  prompt << "Output: "
            "{\"type\":\"action\",\"tool\":\"ps\",\"parameters\":[\"aux\"],"
            "\"raw_text\":\"show me all running processes\"}\n";
  prompt << "User: \"how do I create a directory\"\n";
  prompt << "Output: "
            "{\"type\":\"query\",\"tool\":\"mkdir\",\"parameters\":[],\"raw_"
            "text\":\"how do I create a directory\"}\n";
  prompt << "User: \"" << user_text << "\"\n";
  prompt << "Output: ";
  return prompt.str();
}

std::string
LanguageInterface::build_verbalise_prompt(const Intent &intent,
                                          const Observation &obs) const {
  std::ostringstream prompt;
  prompt << "Briefly describe what happened:\n";
  prompt << "Command: " << intent.tool;
  for (const auto &p : intent.parameters)
    prompt << " " << p;
  prompt << "\nExit code: " << obs.exit_code << "\n";
  if (!obs.stdout_str.empty())
    prompt << "Output: " << obs.stdout_str.substr(0, 300) << "\n";
  if (!obs.stderr_str.empty())
    prompt << "Error: " << obs.stderr_str.substr(0, 200) << "\n";
  prompt << "One short sentence:\n";
  return prompt.str();
}

LanguageInterface::ParseResult
LanguageInterface::parse_llm_response(const std::string &response) const {
  ParseResult result;
  result.raw_response = response;
  std::regex json_re(R"(\{[\s\S]*"tool"[\s\S]*\})");
  std::smatch match;
  if (std::regex_search(response, match, json_re)) {
    try {
      auto j = nlohmann::json::parse(match[0].str());
      result.intent.type = j.value("type", "action");
      result.intent.tool = j.value("tool", "");
      result.intent.parameters =
          j.value("parameters", std::vector<std::string>{});
      result.confidence = 0.8;
      return result;
    } catch (...) {
    }
  }
  std::regex tool_re("\"tool\"\\s*:\\s*\"([^\"]+)\"");
  if (std::regex_search(response, match, tool_re)) {
    result.intent.tool = match[1].str();
    result.intent.type = "action";
    result.confidence = 0.4;
  }
  return result;
}

LanguageInterface::ParseResult
LanguageInterface::parse(const std::string &user_text) {
  if (ready_) {
    std::string prompt = build_parse_prompt(user_text);
    std::string response = run_ollama(prompt, 128, 0.0);
    if (!response.empty()) {
      auto result = parse_llm_response(response);
      // Reject obviously bad LLM responses: placeholder tool names,
      // empty tools, or tools that look like JSON keys
      if (result.confidence > 0.5 && !result.intent.tool.empty() &&
          result.intent.tool != "command_name" &&
          result.intent.tool != "tool" &&
          result.intent.tool.find("{{") == std::string::npos) {
        return result;
      }
      spdlog::warn(
          "LLM returned bad parse (tool='{}'), falling back to heuristic",
          result.intent.tool);
    }
  }
  ParseResult result;
  result.intent = heuristic_parse(user_text);
  result.confidence = result.intent.tool.empty() ? 0.0 : 0.6;
  return result;
}

std::string LanguageInterface::verbalise(const Intent &intent,
                                         const Observation &obs) {
  if (ready_) {
    std::string prompt = build_verbalise_prompt(intent, obs);
    std::string response = run_ollama(prompt, 64, 0.3);
    if (!response.empty()) {
      response.erase(0, response.find_first_not_of(" \n\r"));
      if (!response.empty())
        response.erase(response.find_last_not_of(" \n\r") + 1);
      if (response.size() > 500)
        response = response.substr(0, 497) + "...";
      return response;
    }
  }
  if (obs.exit_code == 0) {
    if (!obs.stdout_str.empty()) {
      int lines = 1;
      for (char c : obs.stdout_str)
        if (c == '\n')
          lines++;
      return "Command '" + intent.tool + "' succeeded (" +
             std::to_string(obs.stdout_str.size()) + " bytes, " +
             std::to_string(lines) + " lines)";
    }
    return "Command '" + intent.tool + "' completed successfully (no output)";
  } else if (obs.exit_code == 127) {
    return "Command '" + intent.tool + "' was not found on the system.";
  } else if (obs.exit_code == -1) {
    return "Command '" + intent.tool + "' timed out.";
  } else if (!obs.stderr_str.empty()) {
    return "Command '" + intent.tool +
           "' failed: " + obs.stderr_str.substr(0, 150);
  }
  return "Command '" + intent.tool + "' exited with code " +
         std::to_string(obs.exit_code);
}

std::string
LanguageInterface::generate_download_script(const std::string &dest_path) {
  std::ostringstream script;
  script << "#!/bin/bash\n"
         << "# neaigon now uses ollama by default, but you can also\n"
         << "# download TinyLlama for local inference without ollama:\n\n"
         << "set -e\n"
         << "MODEL_URL=\"https://huggingface.co/TheBloke/TinyLlama-1.1B-GGUF/"
            "resolve/main/tinyllama-1.1b.Q4_K_M.gguf\"\n"
         << "DEST=\"" << dest_path << "\"\n"
         << "mkdir -p $(dirname \"$DEST\")\n"
         << "wget -O \"$DEST\" \"$MODEL_URL\"\n"
         << "echo \"Done!\"\n";
  return script.str();
}

Intent LanguageInterface::heuristic_parse(const std::string &user_text) {
  Intent intent;
  intent.raw_text = user_text;
  intent.type = "action";

  std::string lower = user_text;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);
  lower.erase(0, lower.find_first_not_of(" \t\n\r"));
  lower.erase(lower.find_last_not_of(" \t\n\r") + 1);

  std::vector<std::string> words;
  std::stringstream ss(user_text);
  std::string w;
  while (ss >> w)
    words.push_back(w);
  if (words.empty())
    return intent;

  if (lower.find("how do i ") == 0 || lower.find("how to ") == 0 ||
      lower.find("what is ") == 0 || lower.find("what does ") == 0 ||
      lower.find("explain ") == 0 || lower.find("why ") == 0 ||
      lower.find("tell me") == 0) {
    intent.type = "query";
    intent.tool = "";
    return intent;
  }

  if (lower.find("generate ") == 0 || lower.find("write ") == 0 ||
      lower.find("create ") == 0 || lower.find("make ") == 0) {
    if (lower.find("python") != std::string::npos ||
        lower.find("cpp") != std::string::npos ||
        lower.find("rust") != std::string::npos ||
        lower.find("javascript") != std::string::npos ||
        lower.find("function") != std::string::npos ||
        lower.find("class") != std::string::npos) {
      intent.type = "action";
      intent.tool = "generate";
      intent.raw_text = user_text;
      for (const auto &ww : words) {
        std::string lw = ww;
        std::transform(lw.begin(), lw.end(), lw.begin(), ::tolower);
        if (lw == "generate" || lw == "write" || lw == "create" ||
            lw == "make" || lw == "a" || lw == "an" || lw == "the")
          continue;
        intent.parameters.push_back(ww);
      }
      return intent;
    }
  }

  if (lower.find("install ") != std::string::npos) {
    intent.tool = "apt";
    intent.parameters.push_back("install");
    for (const auto &wr : words) {
      std::string lwr = wr;
      std::transform(lwr.begin(), lwr.end(), lwr.begin(), ::tolower);
      if (lwr == "install" || lwr == "apt" || lwr == "apt-get" ||
          lwr == "package" || lwr == "the" || lwr == "a")
        continue;
      intent.parameters.push_back(wr);
    }
    return intent;
  }

  if (lower.find("list") != std::string::npos ||
      lower.find("show") != std::string::npos) {
    intent.tool = "ls";
    if (lower.find("all") != std::string::npos)
      intent.parameters.push_back("-la");
    return intent;
  }

  if (lower.find("read ") != std::string::npos ||
      lower.find("cat ") != std::string::npos) {
    intent.tool = "cat";
    for (const auto &wr : words) {
      std::string lwr = wr;
      std::transform(lwr.begin(), lwr.end(), lwr.begin(), ::tolower);
      if (lwr == "read" || lwr == "show" || lwr == "cat" || lwr == "file" ||
          lwr == "the" || lwr == "a")
        continue;
      intent.parameters.push_back(wr);
    }
    return intent;
  }

  if (lower.find("remove ") != std::string::npos ||
      lower.find("delete ") != std::string::npos) {
    intent.tool = "rm";
    if (lower.find("directory") != std::string::npos)
      intent.parameters.push_back("-rf");
    return intent;
  }

  if (lower.find("current directory") != std::string::npos ||
      lower.find("where am i") != std::string::npos) {
    intent.tool = "pwd";
    return intent;
  }

  if (words.size() >= 1) {
    std::string first_word = words[0];
    std::string first_lower = first_word;
    std::transform(first_lower.begin(), first_lower.end(), first_lower.begin(),
                   ::tolower);
    static const std::unordered_set<std::string> english = {
        "a",     "an",     "the",    "is",   "are",   "was",   "were",  "be",
        "been",  "have",   "has",    "had",  "do",    "does",  "did",   "will",
        "would", "could",  "should", "may",  "might", "can",   "shall", "need",
        "to",    "of",     "in",     "for",  "on",    "with",  "at",    "by",
        "from",  "as",     "into",   "this", "that",  "these", "those", "i",
        "me",    "my",     "we",     "you",  "he",    "she",   "it",    "they",
        "their", "please", "hello",  "hi",   "hey",   "what",  "why",   "how"};
    if (!first_lower.empty() && std::isalpha(first_lower[0]) &&
        english.find(first_lower) == english.end()) {
      intent.tool = first_word;
      for (size_t i = 1; i < words.size(); ++i)
        intent.parameters.push_back(words[i]);
      return intent;
    }
  }
  return intent;
}

} // namespace neaigon