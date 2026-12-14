#include "observer.hpp"
#include <algorithm>
#include <cctype>
#include <regex>
#include <set>
#include <spdlog/spdlog.h>
#include <sstream>
#include <unordered_map>

namespace neaigon {

// ---- Command operand table ----
// Maps commands to their required operands and how to construct valid
// invocations
struct OperandProfile {
  std::string
      default_operand; // e.g., "/etc/passwd", "/tmp/neaigon_testdir", "."
  std::string
      setup; // shell command to run BEFORE experiment (fixture creation)
  std::string prefix;  // extra args before operand (e.g., "root" for grep)
  std::string postfix; // extra args after operand
};

static const std::unordered_map<std::string, OperandProfile> k_operand_table = {
    // File readers
    {"cat", {"/etc/passwd", "", "", ""}},
    {"head", {"/etc/passwd", "", "", ""}},
    {"tail", {"/etc/passwd", "", "", ""}},
    {"wc", {"/etc/passwd", "", "", ""}},
    {"nl", {"/etc/passwd", "", "", ""}},
    {"od", {"/etc/passwd", "", "", ""}},
    {"tac", {"/etc/passwd", "", "", ""}},
    {"rev", {"/etc/passwd", "", "", ""}},
    {"sort", {"/etc/passwd", "", "", ""}},
    {"uniq", {"/etc/passwd", "", "", ""}},
    {"cut", {"/etc/passwd", "", "", ""}},
    {"comm", {"/etc/passwd", "", "", ""}},
    {"pr", {"/etc/passwd", "", "", ""}},
    {"fold", {"/etc/passwd", "", "", ""}},
    {"expand", {"/etc/passwd", "", "", ""}},
    {"unexpand", {"/etc/passwd", "", "", ""}},
    {"paste", {"/etc/passwd", "", "", ""}},
    {"tee", {"/etc/passwd", "", "", ""}},
    {"less", {"/etc/passwd", "", "", ""}},
    {"more", {"/etc/passwd", "", "", ""}},

    // Pattern + file commands
    {"grep", {"/etc/passwd", "", "root", ""}},
    {"egrep", {"/etc/passwd", "", "root", ""}},
    {"fgrep", {"/etc/passwd", "", "root", ""}},
    {"sed", {"/etc/passwd", "", "-n p", ""}},
    {"awk", {"/etc/passwd", "", "{print}", ""}},

    // Creation commands
    {"mkdir",
     {"/tmp/neaigon_testdir",
      "mkdir -p /tmp/neaigon_testdir 2>/dev/null; rm -rf /tmp/neaigon_testdir; "
      "mkdir -p /tmp/neaigon_testdir",
      "", ""}},
    {"touch",
     {"/tmp/neaigon_testfile",
      "echo 'test content' > /tmp/neaigon_testfile 2>/dev/null", "", ""}},
    {"cp", {"/etc/passwd", "", "", "/tmp/neaigon_cp_target"}},
    {"mv",
     {"/tmp/neaigon_testfile", "touch /tmp/neaigon_testfile", "",
      "/tmp/neaigon_mv_target"}},
    {"ln", {"/etc/passwd", "", "", "/tmp/neaigon_ln_target"}},
    {"rmdir",
     {"/tmp/neaigon_rmdir_test", "mkdir -p /tmp/neaigon_rmdir_test", "", ""}},

    // Find
    {"find", {".", "", "", ""}},

    // tar (needs file arg and directory to archive)
    {"tar",
     {"/tmp/neaigon_testdir",
      "mkdir -p /tmp/neaigon_testdir; echo data > "
      "/tmp/neaigon_testdir/file.txt",
      "", ""}},

    // Network tools — use localhost to avoid hanging
    {"ssh", {"localhost", "", "", ""}},
    {"curl", {"http://localhost", "", "", ""}},
    {"wget", {"http://localhost", "", "", ""}},

    // Differ
    {"diff", {"/etc/passwd", "", "", "/etc/passwd"}},
    {"cmp", {"/etc/passwd", "", "", "/etc/passwd"}},
};

// Try to get an operand profile from the table. If not found, use /etc/passwd.
static OperandProfile get_operand(const std::string &cmd) {
  auto it = k_operand_table.find(cmd);
  if (it != k_operand_table.end())
    return it->second;
  return {"/etc/passwd", "", "", ""}; // universal fallback
}

// Split a string by spaces into argument tokens
static std::vector<std::string> split_args(const std::string &s) {
  std::vector<std::string> args;
  std::stringstream ss(s);
  std::string a;
  while (ss >> a)
    args.push_back(a);
  return args;
}

// Build action args for a given command with operand and optional option arg
static void build_command_args(const std::string &command,
                               std::vector<std::string> &args,
                               const std::string &opt_with_arg,
                               const OperandProfile &profile) {
  // If setup is needed, we run setup then the command all via sh -c
  // Otherwise we build direct argv
  if (!profile.setup.empty()) {
    // Run via shell: setup; command args operand
    std::string cmd = profile.setup + "; " + command;
    if (!opt_with_arg.empty())
      cmd += " " + opt_with_arg;
    if (!profile.prefix.empty())
      cmd += " " + profile.prefix;
    if (!profile.default_operand.empty())
      cmd += " " + profile.default_operand;
    if (!profile.postfix.empty())
      cmd += " " + profile.postfix;
    args.clear();
    args.push_back("-c");
    args.push_back(cmd);
  } else {
    // Direct execution
    if (!opt_with_arg.empty()) {
      auto oa = split_args(opt_with_arg);
      args.insert(args.end(), oa.begin(), oa.end());
    }
    if (!profile.prefix.empty()) {
      auto pf = split_args(profile.prefix);
      args.insert(args.end(), pf.begin(), pf.end());
    }
    if (!profile.default_operand.empty())
      args.push_back(profile.default_operand);
    if (!profile.postfix.empty()) {
      auto po = split_args(profile.postfix);
      args.insert(args.end(), po.begin(), po.end());
    }
  }
}

// Determine default value for option that requires an arg
static std::string get_option_value(const std::string &opt_str,
                                    const std::string &arg_name) {
  std::string hint = arg_name;
  std::transform(hint.begin(), hint.end(), hint.begin(), ::tolower);

  // Numeric options
  if (hint.find("count") != std::string::npos ||
      hint.find("number") != std::string::npos ||
      hint.find("size") != std::string::npos ||
      hint.find("width") != std::string::npos ||
      hint.find("length") != std::string::npos ||
      hint.find("depth") != std::string::npos ||
      hint.find("level") != std::string::npos ||
      hint.find("tabsize") != std::string::npos ||
      hint.find("block") != std::string::npos ||
      hint.find("tape") != std::string::npos ||
      hint.find("port") != std::string::npos ||
      hint.find("context") != std::string::npos ||
      hint.find("num") != std::string::npos)
    return "5";

  // Mode/permission options
  if (hint.find("mode") != std::string::npos ||
      hint.find("perm") != std::string::npos ||
      hint.find("mask") != std::string::npos)
    return "755";

  // File/path options
  if (hint.find("file") != std::string::npos ||
      hint.find("path") != std::string::npos ||
      hint.find("name") != std::string::npos ||
      hint.find("exclude") != std::string::npos ||
      hint.find("include") != std::string::npos ||
      hint.find("script") != std::string::npos ||
      hint.find("key") != std::string::npos)
    return "/tmp/neaigon_testfile";

  // Directory options
  if (hint.find("dir") != std::string::npos ||
      hint.find("folder") != std::string::npos)
    return "/tmp/neaigon_testdir";

  // Delimiter
  if (hint.find("delim") != std::string::npos ||
      hint.find("separator") != std::string::npos)
    return ",";

  // Pattern/regex
  if (hint.find("pattern") != std::string::npos ||
      hint.find("regex") != std::string::npos ||
      hint.find("match") != std::string::npos)
    return "root";

  // Color
  if (hint.find("color") != std::string::npos)
    return "auto";

  // Time/date
  if (hint.find("time") != std::string::npos ||
      hint.find("date") != std::string::npos ||
      hint.find("sec") != std::string::npos)
    return "5";

  // Format/label/string options
  if (hint.find("format") != std::string::npos ||
      hint.find("label") != std::string::npos ||
      hint.find("style") != std::string::npos ||
      hint.find("type") != std::string::npos)
    return "test";

  // For tar --create, --extract, etc.
  if (opt_str == "--create" || opt_str == "-c" || opt_str == "--extract" ||
      opt_str == "-x" || opt_str == "--list" || opt_str == "-t")
    return ""; // These are boolean flags for tar

  // For --directory=/devices
  if (hint.find("director") != std::string::npos &&
      hint.find("device") != std::string::npos)
    return "read";

  // For --binary
  if (hint.find("binary") != std::string::npos)
    return "binary";

  // Generic
  return "test";
}

// Build opt_with_arg string from option and its value
static std::string build_opt_with_arg(const std::string &opt_str,
                                      const std::string &opt_value) {
  if (opt_value.empty())
    return opt_str; // boolean flag

  if (opt_str.find("=") != std::string::npos)
    return opt_str; // already has = and placeholder
  if (opt_str.size() > 2 && opt_str[1] == '-')
    return opt_str + "=" + opt_value;
  return opt_str + " " + opt_value;
}

// ---- Observer ----
Observer::Observer(CausalModel &model, PatternMemory &memory)
    : model_(model), memory_(memory) {
  spdlog::info("Observer created");
}

void Observer::learn(const std::string &command, const Prediction &prediction,
                     const Observation &observation) {
  spdlog::info("Observer: learning from '{}' (exit={})", command,
               observation.exit_code);

  model_.add_node(command, NodeType::COMMAND, command);
  std::string outcome_id = command + "_success";
  model_.add_edge(command, outcome_id, "produces", ProvenanceType::SANDBOX);
  bool success = (observation.exit_code == 0);
  model_.observe_edge(command, outcome_id, success);

  if (!model_.has_node(command + "_discovered")) {
    model_.add_node(command + "_discovered", NodeType::ABSTRACT, "", true);
    spdlog::info("Observer: discovered new command '{}'", command);
  }
  check_seed_rules(command, observation);

  if (observation.exit_code != 127 && on_command_confirmed)
    on_command_confirmed(command);

  bool has_total_header = false;
  if (!observation.stdout_str.empty()) {
    std::stringstream ss(observation.stdout_str);
    std::string first_line;
    std::getline(ss, first_line);
    if (first_line.find("total ") == 0 || first_line.find("total\t") == 0)
      has_total_header = true;
  }
  if (observation.exit_code == 0 && !observation.stdout_str.empty() &&
      observation.stdout_str.find("usage:") == std::string::npos &&
      observation.stdout_str.find("Usage:") == std::string::npos &&
      !has_total_header)
    generate_token_experiments(command, observation);
  else
    spdlog::debug("Observer: skipping token formation for '{}' "
                  "(exit={}, stdout={}bytes)",
                  command, observation.exit_code,
                  observation.stdout_str.size());

  if (success != (prediction.success_probability > 0.5))
    handle_mismatch(command, prediction.expected_outcome, observation);
}

void Observer::check_seed_rules(const std::string &command,
                                const Observation &obs) {
  if (obs.stderr_str.find("command not found") != std::string::npos ||
      obs.stderr_str.find("not found") != std::string::npos ||
      obs.stderr_str.find("No such file") != std::string::npos ||
      obs.exit_code == 127) {
    model_.add_node("installation", NodeType::INSTALLATION, "installation");
    model_.add_edge(command, "installation", "requires", ProvenanceType::SANDBOX);
  }
  if (obs.exit_code == 0)
    model_.add_edge(command, command + "_success", "exit_code=0", ProvenanceType::SANDBOX);

  bool has_help = obs.exit_code == 0 &&
                  (obs.stdout_str.find("--help") != std::string::npos ||
                   obs.stdout_str.find("usage:") != std::string::npos ||
                   obs.stdout_str.find("Usage:") != std::string::npos);
  if (has_help && !obs.stdout_str.empty()) {
    model_.add_node(command + "_help_doc", NodeType::DOCUMENTATION,
                    command + " help");
    model_.add_edge(command, command + "_help_doc", "documents", ProvenanceType::SANDBOX);
    model_.add_node(command + "_usage", NodeType::DOCUMENTATION,
                    command + " usage");
    model_.add_edge(command, command + "_usage", "has_usage", ProvenanceType::SANDBOX);
    process_help_output(command, obs);
  }
}

void Observer::process_help_output(const std::string &command,
                                   const Observation &obs) {
  std::string help_text = obs.stdout_str;
  if (help_text.empty())
    help_text = obs.stderr_str;
  if (help_text.empty())
    return;

  CommandDoc doc = doc_parser_.parse_help(command, help_text);
  if (doc.options.empty() && doc.output_labels.empty())
    doc = doc_parser_.parse_man(command, help_text);

  if (!doc.options.empty() || !doc.output_labels.empty()) {
    doc_parser_.learn_from_doc(model_, doc);
    stored_help_[command] = help_text;
    generate_experiments(command, doc);
  }
}

void Observer::generate_experiments(const std::string &command,
                                    const CommandDoc &doc) {
  spdlog::info("Observer: generating micro-experiments for '{}' options",
               command);
  int priority = doc.options.size();

  auto profile = get_operand(command);
  bool needs_setup = !profile.setup.empty();

  // Detect special commands
  bool is_interpreter = (command == "perl" || command == "python3" ||
                         command == "python" || command == "ruby");
  bool is_shell =
      (command == "sh" || command == "bash" || command == "zsh" ||
       command == "dash" || command == "ksh" || command == "script");

  for (const auto &opt : doc.options) {
    if (opt.long_opt == "--help" || opt.long_opt == "--version" ||
        opt.short_opt == "-h" || opt.short_opt == "-v")
      continue;

    std::string opt_str;
    if (!opt.long_opt.empty())
      opt_str = opt.long_opt;
    else if (!opt.short_opt.empty())
      opt_str = opt.short_opt;
    else
      continue;

    // Determine default value if option requires arg.
    // The DocumentationParser marks requires_arg=true only for REAL
    // parameters (all-uppercase like FILE, N, MODE, COLS), not English
    // description words (like "display", "list").
    std::string opt_value;
    std::string opt_with_arg;
    if (opt.requires_arg) {
      opt_value = get_option_value(opt_str, opt.arg_name);
      opt_with_arg = build_opt_with_arg(opt_str, opt_value);
      spdlog::debug("Observer: option '{}' needs value -> '{}' (arg_name='{}')",
                    opt_str, opt_with_arg, opt.arg_name);
    } else {
      opt_with_arg = opt_str;
    }

    // Build baseline and experiment Actions
    Action baseline_action;
    Action exp_action;

    if (is_interpreter) {
      baseline_action.command = command;
      baseline_action.args = {"-e", "print(1)"};
      exp_action.command = command;
      auto oa = split_args(opt_with_arg);
      exp_action.args = oa;
      exp_action.args.push_back("-e");
      exp_action.args.push_back("print(1)");
    } else if (is_shell) {
      baseline_action.command = command;
      baseline_action.args = {"-c", "echo 1"};
      exp_action.command = command;
      auto oa = split_args(opt_with_arg);
      exp_action.args = oa;
      exp_action.args.push_back("-c");
      exp_action.args.push_back("echo 1");
    } else {
      if (needs_setup) {
        // Run via shell: setup; command opt prefix operand postfix
        baseline_action.command = "sh";
        exp_action.command = "sh";

        auto build_shell = [&](const std::string &opt) -> std::string {
          std::string cmd = profile.setup + "; " + command;
          if (!opt.empty())
            cmd += " " + opt;
          if (!profile.prefix.empty())
            cmd += " " + profile.prefix;
          if (!profile.default_operand.empty())
            cmd += " " + profile.default_operand;
          if (!profile.postfix.empty())
            cmd += " " + profile.postfix;
          return cmd;
        };
        baseline_action.args = {"-c", build_shell("")};
        exp_action.args = {"-c", build_shell(opt_with_arg)};
      } else {
        // Direct execution
        baseline_action.command = command;
        exp_action.command = command;
        build_command_args(command, baseline_action.args, "", profile);
        build_command_args(command, exp_action.args, opt_with_arg, profile);
      }
    }

    baseline_action.timeout_seconds = 5;
    exp_action.timeout_seconds = 5;

    // Determine expected effect
    std::string effect = "unknown effect";
    std::string expected = opt.description;
    std::transform(expected.begin(), expected.end(), expected.begin(),
                   ::tolower);
    if (expected.find("list") != std::string::npos ||
        expected.find("display") != std::string::npos ||
        expected.find("print") != std::string::npos)
      effect = "output information";
    else if (expected.find("sort") != std::string::npos)
      effect = "sort output";
    else if (expected.find("recursive") != std::string::npos)
      effect = "process recursively";
    else if (expected.find("color") != std::string::npos ||
             expected.find("format") != std::string::npos)
      effect = "change output format";
    else if (expected.find("reverse") != std::string::npos)
      effect = "reverse output order";
    else if (expected.find("number") != std::string::npos)
      effect = "number lines";

    Experiment exp;
    exp.id = command + " " + opt_str;
    exp.description = "Verify " + command + " " + opt_str + ": " + effect;
    exp.baseline_action = baseline_action;
    exp.option_action = exp_action;
    exp.expected_effect = effect;
    exp.uncertainty = 1.0;
    exp.priority = priority--;
    exp_queue_.enqueue(std::move(exp));
  }
  spdlog::info("Observer: queued {} experiments for '{}'",
               exp_queue_.pending_count(), command);
}

void Observer::generate_token_experiments(const std::string &command,
                                          const Observation &obs) {
  if (command != "ls" && command != "find" && command != "dir" &&
      command != "tree")
    return;
  std::string output = obs.stdout_str;
  if (output.empty())
    return;

  std::stringstream ss(output);
  std::vector<std::string> tokens;
  std::string token;
  while (ss >> token) {
    if (token.empty() || token[0] == '-' || token[0] == '<' ||
        token[0] == '[' || token.size() > 200 ||
        token.find("://") != std::string::npos)
      continue;
    tokens.push_back(token);
  }
  if (tokens.size() > 10)
    tokens.resize(10);

  for (const auto &tok : tokens) {
    std::string path = (tok[0] == '/') ? tok : ("/tmp/" + tok);
    Experiment exp;
    exp.id = "test " + tok;
    exp.description = "Verify '" + tok + "' exists";
    exp.option_action.command = "test";
    exp.option_action.args = {"-f", path};
    exp.option_action.timeout_seconds = 5;
    exp.expected_effect = "file check";
    exp.uncertainty = 1.0;
    exp.priority = 3;
    exp_queue_.enqueue(std::move(exp));
  }
}

void Observer::handle_mismatch(const std::string &command,
                               const std::string &expected,
                               const Observation &obs) {
  spdlog::debug("Observer: mismatch for '{}'", command);
  if (obs.exit_code != 0 && expected != "failure") {
    std::string latent_id = command + "_latent_fail_reason";
    model_.add_node(latent_id, NodeType::ABSTRACT, "failure cause", false,
                    true);
    model_.add_edge(command, latent_id, "may_fail_due_to", ProvenanceType::SANDBOX);
    if (obs.stderr_str.find("permission denied") != std::string::npos ||
        obs.stderr_str.find("Permission denied") != std::string::npos) {
      model_.add_node("permission_error", NodeType::ABSTRACT, "permission");
      model_.add_edge(command, "permission_error", "requires_permission", ProvenanceType::SANDBOX);
    }
  }
}

} // namespace neaigon