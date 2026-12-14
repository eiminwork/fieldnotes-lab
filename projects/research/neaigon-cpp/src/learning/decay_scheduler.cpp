#include "decay_scheduler.hpp"
#include "utils/logger.hpp"
#include <algorithm>
#include <chrono>
#include <cmath>
#include <ctime>
#include <iomanip>
#include <spdlog/spdlog.h>

namespace neaigon {

DecayScheduler::DecayScheduler(CausalModel &model, ExperimentQueue *exp_queue)
    : model_(model), exp_queue_(exp_queue) {
  spdlog::info("DecayScheduler created with per-edge decay tracking");
}

DecayScheduler::RunResult DecayScheduler::run(double half_life_hours) {
  last_stats_ = {};
  RunResult result;
  size_t total = 0, stale = 0, decayed = 0;
  auto now = std::chrono::system_clock::now();

  for (const auto &[from, edge_list] : model_.all_nodes()) {
    (void)from;
    auto *edges = model_.get_edges(from);
    if (!edges)
      continue;

    for (auto &[to, edge] :
         const_cast<std::vector<std::pair<std::string, CausalEdge>> &>(
             *edges)) {
      total++;

      auto elapsed = std::chrono::duration_cast<std::chrono::hours>(
                         now - edge.last_observed_at)
                         .count();

      std::string edge_key = from + "->" + to;
      auto &hist = decay_history_[edge_key];
      if (elapsed > 24.0) {
        double pre_prob = edge.probability();
        edge.apply_decay(elapsed, half_life_hours);
        double post_prob = edge.probability();

        DecayEvent ev;
        ev.edge_key = edge_key;
        ev.pre_confidence = pre_prob;
        ev.post_confidence = post_prob;
        ev.elapsed_hours = static_cast<double>(elapsed);
        auto t = std::chrono::system_clock::to_time_t(now);
        char buf[32];
        std::strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", std::gmtime(&t));
        ev.decayed_at = buf;
        hist.push_back(ev);

        if (hist.size() > 10)
          hist.erase(hist.begin());

        decayed++;
      }

      if (edge.is_stale(half_life_hours)) {
        stale++;
        edge.mark_stale();
        result.stale_count++;

        if (exp_queue_) {
          Experiment exp;
          exp.id = "reverify:" + from + "->" + to;
          exp.description = "Re-verify stale edge " + from + " -> " + to;
          exp.baseline_action.command = from;
          exp.option_action.command = from;
          exp.option_action.args = {to};
          exp.expected_effect = "restore confidence";
          exp.uncertainty = 0.5;
          exp.priority = 1;
          exp_queue_->enqueue(std::move(exp));
          result.requeued_count++;
        }
      }
    }
  }

  last_stats_ = {total, stale, decayed};
  spdlog::info(
      "DecayScheduler: {} total edges, {} decayed ({} now stale, {:.1f}h "
      "half-life), {} requeued",
      total, decayed, stale, half_life_hours, result.requeued_count);
  return result;
}

double DecayScheduler::average_edge_confidence() const {
  if (last_stats_.total_edges == 0)
    return 0.0;
  double sum = 0.0;
  size_t count = 0;
  for (const auto &[from, _] : model_.all_nodes()) {
    auto *edges = model_.get_edges(from);
    if (!edges)
      continue;
    for (const auto &[to, edge] : *edges) {
      (void)to;
      sum += edge.probability();
      count++;
    }
  }
  return count > 0 ? sum / count : 0.0;
}

std::vector<std::string>
DecayScheduler::edges_needing_reverification(double min_confidence) const {
  std::vector<std::string> result;
  for (const auto &[from, _] : model_.all_nodes()) {
    auto *edges = model_.get_edges(from);
    if (!edges)
      continue;
    for (const auto &[to, edge] : *edges) {
      if (edge.probability() < min_confidence || edge.is_stale(168.0)) {
        result.push_back(from + ":" + to);
      }
    }
  }
  return result;
}

void DecayScheduler::salvage_edge(const std::string &from,
                                  const std::string &to) {
  auto *edge = model_.get_edge(from, to);
  if (!edge)
    return;

  edge->alpha = std::max(edge->alpha, 2.0);
  edge->last_observed_at = std::chrono::system_clock::now();

  if (edge->status == EdgeStatus::STALE)
    edge->mark_stale();
  if (edge->probability() > 0.7 && edge->status == EdgeStatus::STALE) {
    edge->promote(edge->provenance);
  }

  spdlog::info("DecayScheduler: salvaged edge {} -> {} (confidence now "
               "{:.1f}%)",
               from, to, edge->probability() * 100);
}

const std::unordered_map<std::string, std::vector<DecayEvent>> &
DecayScheduler::decay_history() const {
  return decay_history_;
}

} // namespace neaigon
