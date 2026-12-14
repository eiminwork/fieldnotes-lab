#include "engine/cognitive_loop.hpp"
#include "engine/java_sandbox.hpp"
#include "knowledge/knowledge_acquisition_manager.hpp"
#include "learning/chain_learner.hpp"
#include "learning/cross_language_transfer.hpp"
#include "learning/curriculum.hpp"
#include "learning/decay_scheduler.hpp"
#include "learning/pattern_miner.hpp"
#include "learning/sdk_explorer.hpp"
#include "learning/self_improver.hpp"
#include <algorithm>
#include <chrono>
#include <iostream>
#include <spdlog/spdlog.h>
#include <thread>
#include <unordered_set>

namespace neaigon {

void CognitiveEngine::run_autonomous_cycle() {
  static int cc = 0;
  static int learned_cmds = 0;
  static int failed_cmds = 0;
  cc++;

  if (cc % 10 == 0) {
    std::cout << "\r[cycle " << cc << "] explored: " << learned_cmds
              << " cmds learned, " << failed_cmds << " failed"
              << " | knowledge: " << model_->get_commands().size() << " nodes"
              << "       " << std::flush;
  }

  if (observer_->experiments().has_pending()) {
    Experiment *e = observer_->experiments().next_experiment();
    if (e) {
      Action ba = e->baseline_action;
      Action oa = e->option_action;
      ba.timeout_seconds = 10;
      oa.timeout_seconds = 10;
      Observation bo = sandbox_->execute(ba);
      Observation oo = sandbox_->execute(oa);
      finish_experiment(e->id, e, oo, bo);
      return;
    }
  }

  if (cc % 15 == 0) {
    run_parallel_learning();
  }

  if (cc % 10 == 0) {
    for (const auto &[cmd, ht] : observer_->stored_help_) {
      if (model_->has_node(cmd + "_docs_kam"))
        continue;
      if (planner_->is_broken(cmd) || planner_->is_missing(cmd))
        continue;
      knowledge_acq_->process_help(cmd, ht);
      model_->add_node(cmd + "_docs_kam", NodeType::DOCUMENTATION, "processed");
      break;
    }
  }
  if (cc % 20 == 0) {
    chain_learner_->discover_all();
    if (!chain_learner_->chains().empty())
      chain_learner_->store_chains_in_graph();
  }
  if (cc % 30 == 0) {
    pattern_miner_->mine_all();
    if (pattern_miner_->pattern_count() > 0)
      pattern_miner_->store_patterns_in_graph();
  }
  if (cc % 50 == 0 && curriculum_) {
    curriculum_->refresh_from_graph();
  }
  if (cc % 100 == 0 && decay_scheduler_) {
    decay_scheduler_->run(168.0);
  }
  if (cc % 50 == 0 && cross_language_transfer_) {
    cross_language_transfer_->scan_and_transfer();
  }
  if (cc % 300 == 0 && self_improver_) {
    int regressions = self_improver_->run_regression_tests();
    auto si_stats = self_improver_->stats();
    std::cout << "\r[cycle " << cc << "] self-improvement: "
              << si_stats.total_attempts << " attempts, "
              << si_stats.successful_improvements << " successes, "
              << regressions << " regressions passed" << std::endl;
  }

  Action a = planner_->suggest_experiment();
  if (a.command.empty()) {
    std::this_thread::sleep_for(std::chrono::milliseconds(200));
    return;
  }

  static const std::unordered_set<std::string> interactive_cmds = {
      "bashbug", "vim",     "vi",  "nano", "emacs", "less",   "more",
      "man",     "info",    "top", "htop", "watch", "screen", "tmux",
      "ssh",     "telnet",  "ftp", "sftp", "mysql", "psql",   "sqlite3",
      "python",  "python3", "irb", "ghci", "node",  "gdb",    "lldb",
      "bc",      "dc",      "ed",  "ex",   "view",  "rvim",   "rview",
  };
  if (interactive_cmds.count(a.command)) {
    planner_->mark_missing(a.command);
    std::cout << "\r[cycle " << cc << "] SKIP interactive: " << a.command
              << std::endl;
    std::this_thread::sleep_for(std::chrono::milliseconds(50));
    return;
  }

  a.timeout_seconds = 10;
  std::cout << "\r[cycle " << cc << "] testing: " << a.command;
  if (!a.args.empty())
    std::cout << " " << a.args[0];
  std::cout << "..." << std::flush;

  auto exec_start = std::chrono::steady_clock::now();
  Observation ob = sandbox_->execute(a);
  auto exec_end = std::chrono::steady_clock::now();
  Intent intent;
  intent.type = "action";
  intent.tool = a.command;
  Prediction p;
  auto o = model_->predict(a.command);
  if (!o.empty()) {
    auto &[oid, e] = o[0];
    p.command = a.command;
    p.success_probability = e.probability();
    p.uncertainty = e.uncertainty();
    p.expected_outcome = oid;
  } else {
    p.command = a.command;
    p.success_probability = 0.5;
    p.uncertainty = 1.0;
  }

  observer_->learn(a.command, p, ob);

  double cost_units = std::chrono::duration_cast<std::chrono::milliseconds>(
                          exec_end - exec_start)
                          .count() /
                      1000.0;
  planner_->update_cost(a.command, cost_units);
  if (ob.exit_code == 0 && curriculum_) {
    curriculum_->mark_mastered(a.command);
  }

  if (ob.exit_code == 0) {
    learned_cmds++;
    std::cout << " OK (exit=" << ob.exit_code << ")" << std::endl;
  } else if (ob.exit_code == 127) {
    failed_cmds++;
    planner_->mark_missing(a.command);
    std::cout << " MISSING" << std::endl;
  } else {
    failed_cmds++;
    std::cout << " FAIL (exit=" << ob.exit_code << ")" << std::endl;
  }

  Episode ep;
  ep.intent = intent;
  ep.action = a;
  ep.prediction = p;
  ep.observation = ob;
  ep.context = "autonomous";
  memory_->store(ep);

  std::this_thread::sleep_for(std::chrono::milliseconds(50));
}

void CognitiveEngine::run_parallel_learning() {
  if (!sdk_explorer_ || !sandbox_)
    return;

  if (sdk_explorer_->pending_functions().empty()) {
    sdk_explorer_->explore_all();
  }

  auto pending = sdk_explorer_->pending_functions();
  if (pending.empty())
    return;

  std::string chosen_full;
  std::string chosen_lang;
  std::string chosen_short;
  for (const auto &f : pending) {
    if (f.rfind("py:", 0) == 0) {
      chosen_full = f;
      chosen_lang = "py";
      chosen_short = f.substr(3);
      break;
    }
  }
  if (chosen_full.empty()) {
    for (const auto &f : pending) {
      if (f.rfind("js:", 0) == 0) {
        chosen_full = f;
        chosen_lang = "js";
        chosen_short = f.substr(3);
        break;
      }
    }
  }
  if (chosen_full.empty() && !pending.empty()) {
    chosen_full = pending[0];
    auto colon = chosen_full.find(':');
    if (colon != std::string::npos) {
      chosen_lang = chosen_full.substr(0, colon);
      chosen_short = chosen_full.substr(colon + 1);
    }
  }

  if (chosen_full.empty())
    return;

  Sandbox *sb = nullptr;
  if (chosen_lang == "py")
    sb = sandbox_->python_sandbox();
  else if (chosen_lang == "cpp")
    sb = sandbox_->compiler_sandbox();
  else if (chosen_lang == "rs")
    sb = sandbox_->rust_sandbox();
  else if (chosen_lang == "js")
    sb = sandbox_->node_sandbox();
  else if (chosen_lang == "java")
    sb = sandbox_->java_sandbox();

  if (!sb) {
    sdk_explorer_->mark_learned(chosen_full);
    return;
  }

  std::cout << "🔬 Learning: " << chosen_short << " (" << chosen_lang << ")"
            << std::endl;

  auto sig = sb->learn_function(chosen_short);
  if (sig.verified) {
    std::cout << "  ✓ VERIFIED: " << chosen_short << std::endl;
    model_->add_node(chosen_full, NodeType::ABSTRACT,
                     "Learned: " + chosen_short, true, false);
    Intent ii;
    ii.type = "language_learning";
    ii.tool = chosen_lang;
    ii.parameters = {chosen_short};
    Episode ee;
    ee.intent = ii;
    ee.context = "language_learning";
    ee.learning_delta = "learned_function:" + chosen_full;
    memory_->store(ee);
    if (cross_language_transfer_)
      cross_language_transfer_->on_function_learned(chosen_lang, chosen_short,
                                                    sig.return_type, sig.params,
                                                    sig.doc_summary);
  } else {
    std::cout << "  ✗ not verified" << std::endl;
  }

  sdk_explorer_->mark_learned(chosen_full);
}

void CognitiveEngine::process_learning_results() {
  if (!parallel_learning_active_.load(std::memory_order_acquire))
    return;

  int finished = parallel_tasks_finished_.load(std::memory_order_relaxed);
  int total = parallel_total_tasks_;

  if (finished > last_parallel_progress_printed_) {
    print_learning_progress();
  }

  if (finished < total)
    return;

  parallel_learning_active_.store(false, std::memory_order_release);

  std::vector<std::pair<std::string, FunctionSignature>> results;
  {
    std::lock_guard<std::mutex> lock(parallel_result_mutex_);
    results = std::move(parallel_results_);
  }

  auto elapsed =
      std::chrono::duration_cast<std::chrono::seconds>(
          std::chrono::steady_clock::now() - parallel_learning_start_)
          .count();

  if (results.empty()) {
    std::cout << "⚡ Learning batch complete in " << elapsed
              << "s — 0 verified functions\n"
              << std::flush;
    return;
  }

  std::unordered_set<std::string> result_langs;
  for (auto &[name, _] : results)
    result_langs.insert(name.substr(0, name.find(':')));

  std::cout << "✓ PARALLEL LEARNING COMPLETE: " << results.size()
            << " verified in " << result_langs.size() << " languages ("
            << elapsed << "s)\n"
            << std::flush;

  spdlog::info("Parallel learning complete: {} functions verified across {} "
               "languages in {}s",
               results.size(), result_langs.size(), elapsed);

  for (const auto &[full_name, sig] : results) {
    std::string lang_pre = full_name.substr(0, full_name.find(':'));
    std::string name = full_name.substr(full_name.find(':') + 1);
    model_->add_node(full_name, NodeType::ABSTRACT, "Learned: " + name, true,
                     false);
    Intent ii;
    ii.type = "language_learning";
    ii.tool = lang_pre;
    ii.parameters = {name};
    Episode ee;
    ee.intent = ii;
    ee.context = "language_learning";
    ee.learning_delta = "learned_function:" + full_name;
    memory_->store(ee);
    if (cross_language_transfer_)
      cross_language_transfer_->on_function_learned(
          lang_pre, name, sig.return_type, sig.params, sig.doc_summary);
    if (sdk_explorer_)
      sdk_explorer_->mark_learned(full_name);
  }
}

void CognitiveEngine::print_learning_progress() {
  int finished = parallel_tasks_finished_.load(std::memory_order_relaxed);
  int total = parallel_total_tasks_;
  int verified = 0;
  {
    std::lock_guard<std::mutex> lock(parallel_result_mutex_);
    verified = static_cast<int>(parallel_results_.size());
  }
  last_parallel_progress_printed_ = finished;

  if (total <= 0)
    return;

  int pct = (finished * 100) / total;
  int bar_width = 30;
  int filled = (finished * bar_width) / total;
  std::string bar(filled, '#');
  std::string empty(bar_width - filled, '-');

  auto elapsed =
      std::chrono::duration_cast<std::chrono::seconds>(
          std::chrono::steady_clock::now() - parallel_learning_start_)
          .count();

  std::cout << "\r⚡ Learning: [" << bar << empty << "] " << finished << "/"
            << total << " (" << pct << "%)"
            << "  ✓" << verified << " verified"
            << "  " << elapsed << "s" << std::flush;
}

} // namespace neaigon