#include "engine/cognitive_loop.hpp"
#include "engine/language_interface.hpp"
#include "engine/verification_sandbox.hpp"
#include "learning/curriculum.hpp"
#include "benchmark_suite.hpp"
#include "ui/tui.hpp"
#include "utils/cli.hpp"
#include <csignal>
#include <cstdlib>
#include <iostream>
#include <thread>

static neaigon::CognitiveEngine *g_engine = nullptr;

void signal_handler(int) {
  if (g_engine) {
    g_engine->stop();
  }
}

static void print_version() {
  std::cout << "neaigon v0.1.0 — Personal Causal Outcome Engine\n";
}

static void print_help() {
  std::cout << "\n"
            << "Usage: neaigon [options] [subcommand] [args]\n\n"
             << "Options:\n"
             << "  --no-auto, -n         Disable autonomous exploration mode\n"
             << "  --tui, -t             Enable interactive terminal dashboard\n"
             << "  --model, -m <path>    Path to TinyLlama GGUF model\n"
             << "  --download-model [path]  Generate download script\n"
             << "  --context, -c         Show conversation context\n"
             << "  --cost-aware          Enable cost-weighted strategy selection\n"
             << "  --benchmark           Run benchmark suite and exit\n"
             << "  --version, -v         Print version and exit\n"
             << "  --help, -h            Show this help\n\n"
            << "Subcommands:\n"
            << "  status                Show engine status and connected modules\n"
            << "  skills                Show curriculum progress (mastered / total)\n"
            << "  research <topic>      Research a topic and verify claims\n"
            << "  verify <cmd>          Verify a command in the sandbox\n"
            << "\nInteractive commands (no subcommand):\n"
            << "  <command> [args]      Execute a command\n"
            << "  list files            Natural language input (heuristic)\n"
            << "  what is ls            Ask about a command\n"
            << "  why not <cmd>         Explain why a command was rejected\n"
            << "  dump                  Print the causal graph\n"
            << "  verbose, v            Switch to verbose mode\n"
            << "  quiet, q, clean       Switch to clean mode\n"
            << "  exit, quit            Exit\n";
}

static int run_status(neaigon::CognitiveEngine &engine) {
  std::cout << neaigon::CliColor::info("ℹ") << " Status:\n";
  std::cout << "  Ollama model: "
            << (engine.get_ollama_model().empty() ? "none" : engine.get_ollama_model())
            << "\n";
  std::cout << "  Auto mode: " << (engine.auto_mode() ? "ON" : "OFF") << "\n";
  std::cout << "  TUI enabled: " << (engine.tui_renderer() != nullptr ? "yes" : "no")
            << "\n";
  std::cout << "  DB: neaigon.db\n";
  return 0;
}

static int run_skills(neaigon::CognitiveEngine &engine) {
  auto s = engine.curriculum().get_stats();
  std::cout << neaigon::CliColor::success("✓") << " Skills: " << s.mastered_skills
            << "/" << s.total_skills << " mastered, level " << s.current_level
            << "\n";
  return 0;
}

static int run_research(neaigon::CognitiveEngine &engine, const std::string &topic) {
  std::cout << neaigon::CliColor::info("ℹ") << " Researching: " << topic << "\n";
  neaigon::ProgressBar bar("Progress", 40);
  bar.set_progress(0.1);
  engine.research_topic(topic);
  bar.set_progress(0.8);
  bar.set_progress(1.0);
  bar.finish(true);
  std::cout << neaigon::CliColor::success("✓") << " Research complete.\n";
  return 0;
}

static int run_verify(neaigon::CognitiveEngine &engine, const std::string &cmd) {
  std::cout << neaigon::CliColor::info("ℹ") << " Verifying: " << cmd << "\n";
  neaigon::ProgressBar bar("Sandbox", 40);
  bar.set_progress(0.2);
  auto result = engine.verification_sandbox().parse_and_verify(cmd);
  bar.set_progress(1.0);
  if (result.success) {
    bar.finish(true);
    std::cout << neaigon::CliColor::success("✓") << " Verified (" << result.status << ")\n";
  } else {
    bar.finish(false);
    std::cout << neaigon::CliColor::failure("✗") << " Verification failed ("
              << result.status << ")\n";
  }
  return result.success ? 0 : 1;
}

int main(int argc, char *argv[]) {
  bool auto_mode = true;
  bool enable_tui = false;
  bool show_context = false;
  bool cost_aware = false;
  bool run_benchmark = false;
  std::string model_path;
  std::string subcommand;
  std::vector<std::string> sub_args;

  for (int i = 1; i < argc; ++i) {
    std::string arg(argv[i]);
    if (arg == "--no-auto" || arg == "-n") {
      auto_mode = false;
    } else if (arg == "--tui" || arg == "-t") {
      enable_tui = true;
    } else if (arg == "--model" || arg == "-m") {
      if (i + 1 < argc) {
        model_path = argv[++i];
      }
    } else if (arg == "--context" || arg == "-c") {
      show_context = true;
    } else if (arg == "--cost-aware") {
      cost_aware = true;
    } else if (arg == "--benchmark") {
      run_benchmark = true;
    } else if (arg == "--version" || arg == "-v") {
      print_version();
      return 0;
    } else if (arg == "--help" || arg == "-h") {
      print_help();
      return 0;
    } else if (arg == "--download-model") {
      if (i + 1 < argc) {
        model_path = argv[++i];
      }
      auto script = neaigon::LanguageInterface::generate_download_script(model_path);
      std::cout << script;
      return 0;
    } else if (arg.rfind("--", 0) != 0) {
      subcommand = arg;
      for (int j = i + 1; j < argc; ++j)
        sub_args.emplace_back(argv[j]);
      break;
    }
  }

  if (run_benchmark) {
    neaigon::BenchmarkRunner runner;
    runner.add_case("How do I create a directory?", "mkdir");
    runner.add_case("List files in a directory", "ls");
    runner.add_case("How do I copy a file?", "cp");
    runner.add_case("Remove a file", "rm");
    runner.add_case("Find text inside files", "grep");
    runner.add_case("Show current working directory", "pwd");
    runner.add_case("Change directory", "cd");
    runner.add_case("Concatenate and print files", "cat");
    runner.add_case("Count lines in a file", "wc");
    runner.add_case("Sort lines of text", "sort");
    runner.add_case("Remove duplicate lines", "uniq");
    runner.add_case("Print first lines of a file", "head");
    runner.add_case("Print last lines of a file", "tail");
    runner.add_case("Search for a pattern recursively", "grep");
    runner.add_case("Create an empty file", "touch");
    runner.add_case("Print environment variables", "env");
    runner.add_case("Check file type", "file");
    runner.add_case("Compare two files", "diff");
    runner.add_case("Change file permissions", "chmod");
    runner.add_case("Show disk usage", "du");

    std::cout << "\n=== Benchmark Suite (" << runner.total_cases() << " cases) ===\n\n";
    auto results = runner.run_all();
    size_t passed = 0;
    double total_latency = 0.0;
    for (const auto &r : results) {
      std::cout << (r.passed ? "PASS" : "FAIL") << " | "
                << r.latency_ms << " ms | " << r.question << "\n";
      if (!r.answer_snippet.empty()) {
        std::cout << "      -> " << r.answer_snippet << "\n";
      }
      if (r.passed) ++passed;
      total_latency += r.latency_ms;
    }
    std::cout << "\n--- Summary ---\n";
    std::cout << "Passed: " << passed << "/" << results.size() << "\n";
    std::cout << "Avg latency: " << (total_latency / results.size()) << " ms\n";
    return 0;
  }

  if (!subcommand.empty()) {
    neaigon::EngineConfig config;
    config.cost_aware_planning = cost_aware;
    neaigon::CognitiveEngine engine(false, config);
    engine.set_show_context(show_context);
    if (subcommand == "status") {
      return run_status(engine);
    } else if (subcommand == "skills") {
      return run_skills(engine);
    } else if (subcommand == "research") {
      if (sub_args.empty()) {
        std::cerr << neaigon::CliColor::failure("✗") << " Usage: neaigon research <topic>\n";
        return 1;
      }
      engine.init(model_path);
      return run_research(engine, sub_args[0]);
    } else if (subcommand == "verify") {
      if (sub_args.empty()) {
        std::cerr << neaigon::CliColor::failure("✗") << " Usage: neaigon verify <cmd>\n";
        return 1;
      }
      engine.init(model_path);
      return run_verify(engine, sub_args[0]);
    } else {
      std::cerr << neaigon::CliColor::failure("✗") << " Unknown subcommand: " << subcommand << "\n";
      return 1;
    }
  }

  std::unique_ptr<neaigon::TuiRenderer> tui_renderer;
  if (enable_tui) {
    tui_renderer = std::make_unique<neaigon::TuiRenderer>();
    tui_renderer->init();
  }

  std::string ollama_model;
  if (!model_path.empty()) {
  } else if (neaigon::LanguageInterface::check_ollama()) {
    ollama_model = "llama3.2:3b";
    std::cout << neaigon::CliColor::success("✓") << " Auto-detected ollama (model: "
              << ollama_model << ")\n";
  } else {
    std::cout << neaigon::CliColor::warning("⚠") << " Ollama not detected; running in heuristic mode\n";
  }

  neaigon::EngineConfig config;
  config.cost_aware_planning = cost_aware;
  neaigon::CognitiveEngine engine(auto_mode, config);
  engine.set_ollama_model(ollama_model);
  engine.set_show_context(show_context);
  if (tui_renderer) {
    engine.set_tui_renderer(tui_renderer.get());
  }
  g_engine = &engine;
  std::signal(SIGINT, signal_handler);
  std::signal(SIGTERM, signal_handler);

  std::cout << neaigon::CliColor::info("ℹ") << " Initializing engine...\n";
  try {
    engine.init(model_path);
    std::cout << neaigon::CliColor::success("✓") << " Engine ready.\n";
    engine.run();
  } catch (const std::exception &e) {
    std::cerr << neaigon::CliColor::failure("✗") << " Fatal error: " << e.what() << "\n";
    if (tui_renderer)
      tui_renderer->shutdown();
    return 1;
  }

  std::cout << neaigon::CliColor::info("ℹ") << " Shutting down.\n";
  if (tui_renderer)
    tui_renderer->shutdown();
  return 0;
}
