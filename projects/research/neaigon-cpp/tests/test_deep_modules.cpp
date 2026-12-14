#include "../src/knowledge/causal_graph.hpp"
#include "../src/knowledge/documentation_parser.hpp"
#include "../src/knowledge/pattern_memory.hpp"
#include "../src/learning/chain_learner.hpp"
#include "../src/learning/curriculum.hpp"
#include "../src/learning/decay_scheduler.hpp"
#include "../src/learning/hypothesis_verifier.hpp"
#include "../src/learning/negative_knowledge.hpp"
#include <cassert>
#include <iostream>

using namespace neaigon;

static void test_decay_scheduler() {
  std::cout << "=== test_decay_scheduler ===" << std::endl;
  CausalModel model;
  model.add_node("cmd_a", NodeType::COMMAND, "Command A");
  model.add_node("cmd_b", NodeType::COMMAND, "Command B");
  model.add_node("out_a", NodeType::ABSTRACT);
  model.add_edge("cmd_a", "out_a", "causes", ProvenanceType::SANDBOX);
  model.add_edge("cmd_b", "out_a", "causes", ProvenanceType::SANDBOX);
  auto *e1 = model.get_edge("cmd_a", "out_a");
  auto *e2 = model.get_edge("cmd_b", "out_a");
  assert(e1 && e2);
  e1->observe(true, ProvenanceType::SANDBOX);
  e1->observe(true, ProvenanceType::SANDBOX);
  e2->observe(true, ProvenanceType::SANDBOX);

  DecayScheduler ds(model);
  auto result = ds.run(168.0);
  // All edges freshly observed, none should be stale
  assert(result.stale_count == 0);
  double avg = ds.average_edge_confidence();
  assert(avg > 0.5);

  // Test salvage edge
  ds.salvage_edge("cmd_a", "out_a");
  auto revived = model.get_edge("cmd_a", "out_a");
  assert(revived && revived->alpha > 0);

  // Test edges needing re-verification
  auto needs_rv = ds.edges_needing_reverification(0.99);
  // At least one edge should need verification at 0.99 threshold
  assert(!needs_rv.empty());

  std::cout << "  decay_scheduler: PASSED" << std::endl;
}

static void test_negative_knowledge() {
  std::cout << "=== test_negative_knowledge ===" << std::endl;
  CausalModel model;
  model.add_node("cmd", NodeType::COMMAND);
  model.add_node("bad_option", NodeType::ABSTRACT);

  NegativeKnowledge nk(model);

  // Record single refutation
  nk.record("cmd", "bad_option", "syntax error: unexpected token");
  assert(nk.count() == 1);
  assert(nk.is_refuted("cmd", "bad_option"));
  assert(nk.has_any_refuted("cmd"));
  assert(!nk.is_refuted("cmd", "good_option"));

  // Test explain_refutation
  std::string explanation = nk.explain_refutation("cmd", "bad_option");
  assert(!explanation.empty());
  assert(explanation.find("syntax error") != std::string::npos);

  // Test categorization
  assert(NegativeKnowledge::categorize_reason("syntax error") == "syntax");
  assert(NegativeKnowledge::categorize_reason("permission denied") ==
         "permission");
  assert(NegativeKnowledge::categorize_reason("out of memory error") ==
         "memory");
  assert(NegativeKnowledge::categorize_reason("timeout occurred") == "timing");
  assert(NegativeKnowledge::categorize_reason("undefined variable 'x'") ==
         "semantic");

  // Test batch recording (dedup)
  nk.record_batch({{"cmd", "bad_option", "already recorded"},
                   {"cmd", "bad_option2", "new refutation"}});
  assert(nk.count() == 2); // only bad_option2 is new

  // Test stats
  auto stats = nk.stats();
  assert(stats.total_refuted == 2);
  assert(stats.syntax_errors >= 1);

  // Test by_category
  auto by_cat = nk.by_category();
  assert(!by_cat.empty());

  std::cout << "  negative_knowledge: PASSED" << std::endl;
}

static void test_hypothesis_verifier() {
  std::cout << "=== test_hypothesis_verifier ===" << std::endl;
  CausalModel model;
  PatternMemory memory(":memory:");

  model.add_node("ls", NodeType::COMMAND, "list files");
  model.add_node("ls_-l", NodeType::ABSTRACT, "long format");

  HypothesisVerifier hv(model, memory);

  // Ingest a hypothesis
  std::vector<Hypothesis> hyps;
  Hypothesis h;
  h.from = "ls";
  h.to = "ls_-l";
  h.relation = "causes";
  h.mechanism = "-l means long format output";
  h.confidence = 0.5;
  hyps.push_back(h);
  hv.ingest(hyps);
  assert(hv.pending_count() == 1);

  // Verify all
  auto verdicts = hv.verify_all();
  assert(!verdicts.empty());
  assert(hv.pending_count() == 0);

  // At least structural check should pass (both nodes exist + mechanism)
  bool any_verified = false;
  for (const auto &v : verdicts) {
    if (v.verified)
      any_verified = true;
  }
  assert(any_verified);

  // Test is_verified
  assert(hv.is_verified("ls", "ls_-l"));

  // Test stats
  auto stats = hv.stats();
  assert(stats.total_verified > 0);

  // Test clear
  hv.ingest(hyps);
  hv.clear();
  assert(hv.pending_count() == 0);

  std::cout << "  hypothesis_verifier: PASSED" << std::endl;
}

static void test_curriculum_exploration() {
  std::cout << "=== test_curriculum_exploration ===" << std::endl;
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("cat", NodeType::COMMAND, "read");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_edge("ls", "concept:list_files", "causes");
  model.add_edge("cat", "concept:read_file", "causes");
  model.add_edge("grep", "concept:search_text", "causes");

  Curriculum curr(model);
  curr.init_default_curriculum();

  // Test discover_from_graph
  curr.discover_from_graph();

  // Test suggest_exploration_targets
  auto targets = curr.suggest_exploration_targets(3);
  assert(!targets.empty());

  // Test prioritize_unmastered
  auto prio = curr.prioritize_unmastered();
  assert(!prio.empty());

  // Test marks
  curr.mark_mastered("cat");
  assert(curr.is_mastered("cat"));

  // Test stats
  auto stats = curr.get_stats();
  assert(stats.total_skills > 0);
  assert(stats.mastered_skills == 1);
  assert(stats.available_skills > 0);

  // Test learning velocity
  curr.mark_mastered("ls");
  double vel = curr.learning_velocity();
  assert(vel >= 0.0);

  // Test difficulty level
  int level = curr.current_difficulty_level();
  assert(level >= 1);

  std::cout << "  curriculum_exploration: PASSED" << std::endl;
}

static void test_chain_learner_enhanced() {
  std::cout << "=== test_chain_learner_enhanced ===" << std::endl;
  CausalModel model;
  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("grep", NodeType::COMMAND, "search");
  model.add_node("sort", NodeType::COMMAND, "sort");
  model.add_edge("ls", "concept:filesystem", "causes");
  model.add_edge("grep", "concept:filesystem", "causes");
  model.add_edge("sort", "concept:filesystem", "causes");

  ChainLearner cl(model);
  cl.discover_all();

  // Should find chains
  auto chains = cl.chains();
  assert(!chains.empty());

  // Test best_chains
  auto best = cl.best_chains(3);
  assert(!best.empty());
  assert(best[0].confidence >= 0.0);

  // Test suggest_related_commands
  auto related = cl.suggest_related_commands("ls");
  assert(!related.empty());

  std::cout << "  chain_learner_enhanced: PASSED" << std::endl;
}

int main() {
  std::cout << "Running deep module tests..." << std::endl;
  try {
    test_decay_scheduler();
    test_negative_knowledge();
    test_hypothesis_verifier();
    test_curriculum_exploration();
    test_chain_learner_enhanced();
    std::cout << "\nALL DEEP MODULE TESTS PASSED" << std::endl;
    return 0;
  } catch (const std::exception &e) {
    std::cerr << "FAIL: " << e.what() << std::endl;
    return 1;
  }
}