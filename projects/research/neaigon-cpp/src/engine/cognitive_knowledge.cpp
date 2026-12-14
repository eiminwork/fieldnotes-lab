#include "engine/cognitive_loop.hpp"
#include <algorithm>
#include <cctype>
#include <regex>
#include <sstream>

namespace neaigon {

KnowledgeQuery CognitiveEngine::query_from_intent(const Intent &intent) {
  KnowledgeQuery q;
  std::string l = intent.raw_text;
  std::transform(l.begin(), l.end(), l.begin(), ::tolower);

  if (!intent.tool.empty()) {
    std::string tl = intent.tool;
    std::transform(tl.begin(), tl.end(), tl.begin(), ::tolower);

    auto cmds = model_->get_commands();
    bool known = std::find(cmds.begin(), cmds.end(), intent.tool) != cmds.end() ||
                 std::find(cmds.begin(), cmds.end(), tl) != cmds.end();

    if (known) {
      auto edges = model_->get_edges(intent.tool);
      if (edges && !edges->empty()) {
        for (const auto &[to_id, edge] : *edges) {
          if (!edge.mechanism.empty()) {
            std::string mech = edge.mechanism;
            std::transform(mech.begin(), mech.end(), mech.begin(), ::tolower);
            size_t sp = mech.find(' ');
            q.goal = (sp != std::string::npos) ? mech.substr(0, sp) : mech;
            break;
          }
        }
      }
      if (q.goal.empty())
        q.goal = tl;
    } else {
      q.goal = tl;
    }
  }

  auto episodes = memory_->search(intent.raw_text, 5);
  std::unordered_map<std::string, int> target_freq;
  static const std::unordered_set<std::string> stop_words = {
      "the", "a", "an", "is", "are", "was", "were", "be", "been",     "being",
      "have", "has", "had",   "do",     "does",  "did",    "will",
      "would",    "could",    "should",  "may",     "might",   "must", "can",
      "shall",    "to",       "of",      "in",      "for",     "on",   "with",
      "at",       "by",       "from",    "as",      "into",    "through",
      "during",   "before",   "after",   "above",   "below",   "between",
      "out",      "off",      "over",    "under",   "again",   "further",
      "then",     "once",     "here",    "there",   "when",    "where", "why",
      "how",      "all",      "both",    "each",    "few",     "more",  "most",
      "other",    "some",     "such",    "no",      "nor",     "not",   "only",
      "own",      "same",     "so",      "than",    "too",     "very",  "just",
      "because",  "but",      "and",     "or",      "if",      "while", "about",
      "up",       "it",       "its",     "this",    "that",    "these", "those",
      "i",        "me",       "my",      "we",      "our",     "you",   "your",
      "he",       "him",      "his",     "she",     "her",     "they",  "them",
      "their",    "what",     "which",   "who",     "whom",
  };

  for (const auto &ep : episodes) {
    std::string content = ep.intent.raw_text + " " + ep.observation.stdout_str +
                          " " + ep.observation.stderr_str;
    std::transform(content.begin(), content.end(), content.begin(), ::tolower);

    std::istringstream iss(content);
    std::string word;
    while (iss >> word) {
      word.erase(std::remove_if(word.begin(), word.end(), ::ispunct),
                 word.end());
      if (word.empty() || stop_words.count(word))
        continue;
      target_freq[word]++;
    }
  }

  if (!target_freq.empty()) {
    auto best = std::max_element(
        target_freq.begin(), target_freq.end(),
        [](const auto &a, const auto &b) { return a.second < b.second; });
    q.target = best->first;
  }
  if (q.target.empty() && !intent.tool.empty())
    q.target = intent.tool;

  return q;
}

KnowledgeAnswer
CognitiveEngine::answer_from_knowledge(const KnowledgeQuery &query) {
  KnowledgeAnswer answer;
  std::string goal_lower = query.goal;
  std::string target_lower = query.target;
  std::transform(goal_lower.begin(), goal_lower.end(), goal_lower.begin(),
                 ::tolower);
  std::transform(target_lower.begin(), target_lower.end(), target_lower.begin(),
                 ::tolower);

  struct Candidate {
    std::string from_node;
    std::string to_node;
    double conf;
    std::string mechanism;
    std::string provenance_label;
    std::string status_label;
    int observations;
  };
  std::vector<Candidate> candidates;

  for (const auto &[node_id, node] : model_->all_nodes()) {
    auto *edge_vec = model_->get_edges(node_id);
    if (!edge_vec || edge_vec->empty())
      continue;
    for (const auto &[to_id, edge] : *edge_vec) {
      const std::string &from_id = node_id;
      if (edge.status == EdgeStatus::REFUTED)
        continue;

      std::string mech_lower = edge.mechanism;
      std::string pre_lower = edge.precondition;
      std::string post_lower = edge.postcondition;
      std::string rel_lower = edge.relation;
      std::transform(mech_lower.begin(), mech_lower.end(), mech_lower.begin(),
                     ::tolower);
      std::transform(pre_lower.begin(), pre_lower.end(), pre_lower.begin(),
                     ::tolower);
      std::transform(post_lower.begin(), post_lower.end(), post_lower.begin(),
                     ::tolower);
      std::transform(rel_lower.begin(), rel_lower.end(), rel_lower.begin(),
                     ::tolower);

      const auto *to_node = model_->get_node(to_id);
      std::string to_label;
      if (to_node && !to_node->label.empty()) {
        to_label = to_node->label;
        std::transform(to_label.begin(), to_label.end(), to_label.begin(),
                       ::tolower);
      }

      bool goal_matches = goal_lower.empty();
      bool target_matches = target_lower.empty();

      if (!goal_lower.empty()) {
        goal_matches = mech_lower.find(goal_lower) != std::string::npos ||
                       pre_lower.find(goal_lower) != std::string::npos ||
                       post_lower.find(goal_lower) != std::string::npos ||
                       rel_lower.find(goal_lower) != std::string::npos ||
                       to_label.find(goal_lower) != std::string::npos;
      }
      if (!target_lower.empty()) {
        target_matches = mech_lower.find(target_lower) != std::string::npos ||
                         pre_lower.find(target_lower) != std::string::npos ||
                         post_lower.find(target_lower) != std::string::npos ||
                         to_label.find(target_lower) != std::string::npos ||
                         to_id.find(target_lower) != std::string::npos;
      }

      const auto *from_node = model_->get_node(from_id);
      if (from_node && !from_node->label.empty()) {
        std::string from_label = from_node->label;
        std::transform(from_label.begin(), from_label.end(), from_label.begin(),
                       ::tolower);
        if (!goal_lower.empty() &&
            from_label.find(goal_lower) != std::string::npos)
          goal_matches = true;
        if (!target_lower.empty() &&
            from_label.find(target_lower) != std::string::npos)
          target_matches = true;
      }

      std::string from_id_lower = from_id;
      std::transform(from_id_lower.begin(), from_id_lower.end(),
                     from_id_lower.begin(), ::tolower);
      if (!goal_lower.empty() &&
          from_id_lower.find(goal_lower) != std::string::npos)
        goal_matches = true;
      if (!target_lower.empty() &&
          from_id_lower.find(target_lower) != std::string::npos)
        target_matches = true;

      if (goal_matches && target_matches) {
        Candidate cand;
        cand.from_node = from_id;
        cand.to_node = to_id;
        cand.conf = edge.probability();
        cand.mechanism = edge.mechanism;
        cand.provenance_label = provenance_string(edge.provenance);
        cand.status_label = edge_status_string(edge.status);
        cand.observations = static_cast<int>(edge.alpha + edge.beta);
        if (edge.status == EdgeStatus::VERIFIED)
          cand.conf = std::min(1.0, cand.conf * 1.1);
        else if (edge.status == EdgeStatus::HYPOTHESIZED)
          cand.conf *= 0.7;
        else if (edge.status == EdgeStatus::STALE)
          cand.conf *= 0.6;
        candidates.push_back(cand);
      }
    }
  }

  if (candidates.empty()) {
    for (const auto &cmd : model_->get_commands()) {
      std::string cl = cmd;
      std::transform(cl.begin(), cl.end(), cl.begin(), ::tolower);
      bool name_match =
          !target_lower.empty() && cl.find(target_lower) != std::string::npos;
      bool goal_match =
          !goal_lower.empty() && cl.find(goal_lower) != std::string::npos;
      if (name_match || goal_match) {
        Candidate cand;
        cand.from_node = cmd;
        cand.to_node = cmd + "_success";
        cand.conf = name_match ? 0.5 : 0.3;
        auto preds = model_->predict(cmd);
        for (const auto &[t, e] : preds) {
          if (t == cmd + "_success") {
            cand.conf = e.probability();
          }
        }
        cand.status_label = "unverified";
        cand.provenance_label = "none";
        candidates.push_back(cand);
      }
    }
  }

  if (candidates.empty()) {
    answer.found = false;
    answer.explanation = "I don't know about '" + query.goal + " " +
                         query.target +
                         "' yet. Try exploring more commands with --auto mode.";
    return answer;
  }

  std::sort(
      candidates.begin(), candidates.end(),
      [](const Candidate &a, const Candidate &b) { return a.conf > b.conf; });

  const auto &best = candidates[0];
  answer.command = best.from_node;
  answer.confidence = best.conf;
  answer.found = true;

  answer.evidence.push_back(
      best.from_node + " -> " + best.to_node +
      " (confidence: " + std::to_string((int)(best.conf * 100)) + "%)");
  answer.evidence.push_back("status: " + best.status_label +
                            ", provenance: " + best.provenance_label);
  if (!best.mechanism.empty())
    answer.evidence.push_back("why: " + best.mechanism);
  if (best.observations > 0)
    answer.evidence.push_back(std::to_string(best.observations) +
                              " observations");

  std::ostringstream expl;
  expl << "I know '" << best.from_node << "' can help with " << query.target;
  if (!best.mechanism.empty())
    expl << " because " << best.mechanism;
  expl << ". Confidence: " << (int)(best.conf * 100) << "%";
  expl << " (" << best.status_label;
  if (!best.provenance_label.empty())
    expl << ", " << best.provenance_label;
  expl << ")";
  answer.explanation = expl.str();

  if (candidates.size() > 1 && candidates[1].conf > best.conf * 0.8) {
    answer.evidence.push_back("also: " + candidates[1].from_node + " at " +
                              std::to_string((int)(candidates[1].conf * 100)) +
                              "%");
  }

  return answer;
}

} // namespace neaigon
