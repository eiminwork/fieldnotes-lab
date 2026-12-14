#include "engine/cognitive_loop.hpp"
#include "knowledge/experiment_queue.hpp"
#include "learning/ambiguity_handler.hpp"
#include "learning/curriculum.hpp"
#include "learning/goal_decomposer.hpp"
#include "learning/framework_learner.hpp"
#include <algorithm>
#include <cctype>
#include <cstring>
#include <iostream>
#include <regex>
#include <spdlog/spdlog.h>

namespace neaigon {

std::string CognitiveEngine::resolve_pronoun(const std::string &ui) {
  if (conversation_history_.empty() || last_topic_.empty())
    return ui;

  std::string lower = ui;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  for (const auto &pronoun : {"it", "that", "this", "them", "they"}) {
    size_t pos = lower.find(pronoun);
    if (pos != std::string::npos) {
      std::string resolved = ui.substr(0, pos) + last_topic_ +
                             ui.substr(pos + strlen(pronoun));
      spdlog::debug("CognitiveEngine: resolved pronoun '{}' -> '{}'",
                    pronoun, last_topic_);
      return resolved;
    }
  }
  return ui;
}

bool CognitiveEngine::is_research_request(const std::string &ui) const {
  return (!ui.empty() && ui.find("research ") == 0) ||
         (ui == "frameworks" || ui == "list frameworks" || ui == "fw");
}

void CognitiveEngine::handle_research(const std::string &ui) {
  if (!ui.empty() && ui.find("research ") == 0) {
    std::string topic = ui.substr(9);
    framework_learner_->learn_framework(topic);
    auto scaffold = framework_learner_->generate_scaffold(
        framework_learner_->learn_framework(topic), topic);
    std::cout << "\n=== Generated scaffold ===\n" << scaffold << std::endl;
    return;
  }
  if (ui == "frameworks" || ui == "list frameworks" || ui == "fw") {
    framework_learner_->bootstrap_common_frameworks();
    std::cout << "Bootstrapped common framework knowledge." << std::endl;
    return;
  }
}

bool CognitiveEngine::handle_question(const std::string &ui,
                                      const Intent &intent) {
  KnowledgeQuery q = query_from_intent(intent);
  if (q.goal.empty() && q.target.empty()) {
    std::string l = ui;
    std::transform(l.begin(), l.end(), l.begin(), ::tolower);
    static std::regex hdi(R"(how do i (\w+)\s+(?:a|an|the\s+)?(.+))",
                          std::regex::icase);
    std::smatch m;
    if (std::regex_search(l, m, hdi)) {
      q.goal = m[1].str();
      q.target = m[2].str();
    }
  }
  if (!q.goal.empty() || !q.target.empty()) {
    KnowledgeAnswer a = answer_from_knowledge(q);
    if (a.found) {
      std::cout << a.explanation << std::endl;
      return true;
    }
    if (!offline_mode_ && web_searcher_) {
      std::cout << "\n[Researching...] Searching the web for '" << ui << "'"
                << std::endl;
      std::string topic = q.goal.empty() ? q.target : q.goal + " " + q.target;
      research_and_verify(topic, "");
      KnowledgeAnswer a2 = answer_from_knowledge(q);
      if (a2.found) {
        std::cout << a2.explanation << std::endl;
        return true;
      }
      std::cout << "[Research complete — still no verified knowledge for '"
                << topic << "']" << std::endl;
      return true;
    }
  }
  return false;
}

void CognitiveEngine::handle_action(const Intent &intent) {
  auto eps = memory_->similarity_search(intent, 5);
  double as = -1.0;
  int sc = 0;
  for (const auto &[ep, s] : eps) {
    if (ep.intent.tool == intent.tool) {
      as = (as < 0) ? (ep.observation.exit_code == 0 ? 1.0 : 0.0)
                    : as + (ep.observation.exit_code == 0 ? 1.0 : 0.0);
      sc++;
    }
  }
  if (sc > 0)
    as /= static_cast<double>(sc);

  Prediction pred;
  auto out = model_->predict(intent.tool);
  if (!out.empty()) {
    auto &[oid, e] = out[0];
    pred.command = intent.tool;
    double dp = e.probability();
    if (as >= 0.0 && sc >= 2) {
      double w = std::min(0.5, sc * 0.1);
      pred.success_probability = (1.0 - w) * dp + w * as;
    } else
      pred.success_probability = dp;
    pred.uncertainty = e.uncertainty();
    pred.expected_outcome = oid;
  } else {
    pred.command = intent.tool;
    pred.success_probability = (as >= 0.0) ? as : 0.5;
    pred.uncertainty = (as >= 0.0) ? 0.5 : 1.0;
  }

  Action act = planner_->plan(intent);
  auto exec_start = std::chrono::steady_clock::now();
  Observation obs = sandbox_->execute(act);
  auto exec_end = std::chrono::steady_clock::now();
  observer_->learn(intent.tool, pred, obs);
  if (obs.exit_code == 127)
    planner_->mark_missing(intent.tool);

  double cost_units = std::chrono::duration_cast<std::chrono::milliseconds>(
                          exec_end - exec_start)
                          .count() /
                      1000.0;
  planner_->update_cost(intent.tool, cost_units);
  if (obs.exit_code == 0 && curriculum_) {
    curriculum_->mark_mastered(intent.tool);
  }

  Episode ep;
  ep.intent = intent;
  ep.action = act;
  ep.prediction = pred;
  ep.observation = obs;
  ep.context = "user_request";
  memory_->store(ep);
}

void CognitiveEngine::process_user_request(const std::string &ui) {
  spdlog::info("CognitiveEngine: processing '{}'", ui);

  if (is_research_request(ui)) {
    handle_research(ui);
    return;
  }

  std::string resolved_ui = resolve_pronoun(ui);

  auto amb = ambiguity_handler_->check(resolved_ui, conversation_history_);
  if (amb.is_ambiguous && !amb.questions.empty() && verbose_) {
    std::cout << "\n=== Clarification ===" << std::endl;
    for (const auto &q : amb.questions)
      std::cout << q << std::endl;
  }

  std::string parse_input = resolved_ui;
  if (!conversation_history_.empty() && language_ && language_->is_ready()) {
    std::ostringstream ctx;
    ctx << "Recent context: ";
    size_t count = 0;
    for (auto it = conversation_history_.rbegin();
         it != conversation_history_.rend() && count < 3; ++it, ++count) {
      ctx << "[" << it->type << ":" << it->tool << "] ";
    }
    ctx << "\nUser: " << resolved_ui;
    parse_input = ctx.str();
  }

  Intent intent;
  if (language_ && language_->is_ready())
    intent = language_->parse(parse_input).intent;
  else
    intent = LanguageInterface::heuristic_parse(resolved_ui);
  intent.raw_text = resolved_ui;

  if (intent.tool != "generate") {
    conversation_history_.push_back(intent);
    if (conversation_history_.size() > MAX_CONTEXT)
      conversation_history_.pop_front();
    last_topic_ = intent.tool;
  }

  if (intent.type == "goal") {
    auto gt = goal_decomposer_->decompose_intent(intent);
    if (gt) {
      auto act = goal_decomposer_->next_actionable(gt);
      if (act) {
        Intent si;
        si.type = "action";
        si.tool = act->action_command;
        si.parameters = act->action_args;
        si.raw_text = ui;
        intent = si;
      }
    }
  }

  if (ui.find("how ") != std::string::npos ||
      ui.find("what ") != std::string::npos ||
      ui.find("why ") != std::string::npos ||
      ui.find("explain") != std::string::npos) {
    if (!handle_question(ui, intent))
      handle_action(intent);
    return;
  }

  handle_action(intent);
}

void CognitiveEngine::schedule_experiment_on_pool(Experiment *exp) {
  std::string eid = exp->id, ed = exp->description;
  Action ba = exp->baseline_action, oa = exp->option_action;
  ba.timeout_seconds = 5;
  oa.timeout_seconds = 5;
  thread_pool_->submit([this, eid, ed, ba, oa]() {
    Observation bo = sandbox_->execute(ba), oo = sandbox_->execute(oa);
    std::lock_guard<std::mutex> lock(experiment_mutex_);
    Experiment *pe = observer_->experiments().next_experiment();
    while (pe && pe->id != eid)
      pe = observer_->experiments().next_experiment();
    if (pe)
      finish_experiment(eid, pe, oo, bo);
  });
}

void CognitiveEngine::finish_experiment(const std::string &eid, Experiment *exp,
                                        const Observation &obs,
                                        const Observation &bl) {
  bool v = false, inc = (obs.exit_code == -1);
  Intent i;
  i.type = "action";
  i.tool = exp->option_action.command;
  Prediction p;
  observer_->learn(exp->option_action.command, p, obs);
  if (!inc) {
    Observation mutable_obs = obs;
    if (!retry_experiment_with_values(exp, eid, obs, mutable_obs)) {
      v = (obs.exit_code == 0);
      if (obs.exit_code == 0 && bl.exit_code == 0 &&
          (obs.stdout_str != bl.stdout_str || obs.stderr_str != bl.stderr_str))
        v = true;
      if (bl.exit_code == 0 && obs.exit_code != 0)
        v = false;
    } else
      v = true;
  }
  observer_->record_verification(
      exp->option_action.command,
      !exp->option_action.args.empty() ? exp->option_action.args[0] : eid, v);
  observer_->experiments().mark_completed(eid, v);
}

bool CognitiveEngine::retry_experiment_with_values(Experiment *exp,
                                                   const std::string &eid,
                                                   const Observation &fobs,
                                                   Observation &out) {
  std::string opt_str;
  auto sp = eid.find(' ');
  if (sp != std::string::npos) {
    opt_str = eid.substr(sp + 1);
  } else if (exp && !exp->option_action.args.empty()) {
    opt_str = exp->option_action.args[0];
  }

  if (opt_str.empty())
    return false;

  spdlog::info("CognitiveEngine: retrying '{}' with auto-inferred values", eid);

  bool requires_arg =
      (fobs.stderr_str.find("requires an argument") != std::string::npos ||
       fobs.stderr_str.find("missing operand") != std::string::npos ||
       fobs.stderr_str.find("option requires") != std::string::npos ||
       fobs.stderr_str.find("usage") != std::string::npos);

  if (!requires_arg)
    return false;

  Action retry = exp->option_action;
  std::string inferred_value;
  const std::string &cmd = exp->option_action.command;

  auto it = config_.experiments_retry_values.find(cmd);
  if (it != config_.experiments_retry_values.end()) {
    inferred_value = it->second;
  } else {
    inferred_value = config_.experiments_retry_fallback_value;
  }

  retry.args.push_back(inferred_value);
  retry.timeout_seconds = 5;

  Observation retry_obs = sandbox_->execute(retry);
  out = retry_obs;

  if (retry_obs.exit_code == 0) {
    spdlog::info("CognitiveEngine: retry succeeded with value '{}'",
                 inferred_value);
    return true;
  }

  spdlog::warn("CognitiveEngine: retry failed even with inferred value '{}'",
               inferred_value);
  return false;
}

} // namespace neaigon
