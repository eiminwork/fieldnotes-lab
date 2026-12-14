#pragma once

#include "config.hpp"
#include "engine/language_interface.hpp"
#include "engine/observer.hpp"
#include "engine/planner.hpp"
#include "engine/sandbox.hpp"
#include "engine/thread_pool.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "knowledge/web_searcher.hpp"
#include "learning/code_assembler.hpp"
#include "learning/deep_verifier.hpp"
#include "learning/framework_learner.hpp"
#include "learning/meta_causal_graph.hpp"
#include "learning/trace_verbalizer.hpp"
#include "types.hpp"
#include <atomic>
#include <deque>
#include <memory>
#include <string>
#include <unordered_map>

namespace neaigon {

// Forward declare TUI
class TuiRenderer;

// Forward declarations for modules used via unique_ptr
class InteractiveRefiner;
class MathSandbox;
class KnowledgeAcquisitionManager;
class GoalDecomposer;
class ErrorAnalyst;
class Curriculum;
class SDKExplorer;
class CounterfactualEngine;
class PatternMiner;
class ChainLearner;
class CommandAliasing;
class CorrectionLearning;
class AmbiguityHandler;
class IntegrationTestRunner;
class SelfImprover;
class CrossLanguageTransfer;
class VerificationSandbox;
class PropertyTestSuite;
class HypothesisVerifier;
class NegativeKnowledge;
class DecayScheduler;
struct Experiment;
struct DocClaim;

class CognitiveEngine {
public:
  CognitiveEngine(bool auto_mode = true, EngineConfig config = EngineConfig{});
  ~CognitiveEngine();

  void init(const std::string &model_path = "",
            const std::string &db_path = "neaigon.db");
  void set_ollama_model(const std::string &m) { ollama_model_ = m; }
  std::string get_ollama_model() const { return ollama_model_; }
  bool auto_mode() const { return auto_mode_; }
  TuiRenderer *tui_renderer() const { return tui_renderer_; }
  void set_tui_renderer(TuiRenderer *tui) { tui_renderer_ = tui; }
  void set_show_context(bool show) { show_context_ = show; }
  void process_user_request(const std::string &user_input);
  void run();
  void run_autonomous_cycle();
  void stop();

  // Knowledge-Grounded QA: answer questions by walking the causal graph
  // instead of just executing a command.
  KnowledgeAnswer answer_from_knowledge(const KnowledgeQuery &query);

  // Layer 5 — Interactive Refinement & "Why" Trace
  TraceVerbalizer &verbalizer() { return *verbalizer_; }
  InteractiveRefiner &refiner() { return *refiner_; }

  // Meta Layer — Self-Improvement & Meta-Causal Learning
  MetaCausalGraph &meta() { return *meta_graph_; }
  void run_meta_cycle();

  // Access to wired modules (for testing/external use)
  MathSandbox &math() { return *math_sandbox_; }
  KnowledgeAcquisitionManager &kam() { return *knowledge_acq_; }
  GoalDecomposer &goal_decomposer() { return *goal_decomposer_; }
  ErrorAnalyst &error_analyst() { return *error_analyst_; }
  Curriculum &curriculum() { return *curriculum_; }
  SDKExplorer &sdk_explorer() { return *sdk_explorer_; }
  CounterfactualEngine &counterfactual() { return *counterfactual_; }
  PatternMiner &pattern_miner() { return *pattern_miner_; }
  ChainLearner &chain_learner() { return *chain_learner_; }
  CommandAliasing &command_aliasing() { return *command_aliasing_; }
  CorrectionLearning &correction_learning() { return *correction_learning_; }
  AmbiguityHandler &ambiguity_handler() { return *ambiguity_handler_; }
  IntegrationTestRunner &integration_tester() { return *integration_tester_; }
  // Phase 0 — Newly wired modules
  SelfImprover &self_improver() { return *self_improver_; }
  CrossLanguageTransfer &cross_language_transfer() {
    return *cross_language_transfer_;
  }
  VerificationSandbox &verification_sandbox() { return *verification_sandbox_; }
  PropertyTestSuite &property_test_suite() { return *property_test_suite_; }

  void research_topic(const std::string &topic) { research_and_verify(topic); }

private:
  std::unique_ptr<SandboxManager> sandbox_;
  std::unique_ptr<CausalModel> model_;
  std::unique_ptr<PatternMemory> memory_;
  std::unique_ptr<Planner> planner_;
  std::unique_ptr<Observer> observer_;
  std::unique_ptr<LanguageInterface> language_;
  std::unique_ptr<TraceVerbalizer> verbalizer_;
  std::unique_ptr<InteractiveRefiner> refiner_;
  std::unique_ptr<CodeAssembler> code_assembler_;
  std::unique_ptr<MetaCausalGraph> meta_graph_;
  std::unique_ptr<ThreadPool> thread_pool_;

  // Math Sandbox — Verified symbolic mathematics via SymPy
  std::unique_ptr<MathSandbox> math_sandbox_;

  // === 15 newly wired modules ===
  // Layer 3 — Knowledge Acquisition
  std::unique_ptr<KnowledgeAcquisitionManager> knowledge_acq_;
  // Layer 4 — Advanced Learning
  std::unique_ptr<ErrorAnalyst> error_analyst_;
  std::unique_ptr<Curriculum> curriculum_;
  std::unique_ptr<SDKExplorer> sdk_explorer_;
  std::unique_ptr<CounterfactualEngine> counterfactual_;
  std::unique_ptr<PatternMiner> pattern_miner_;
  std::unique_ptr<ChainLearner> chain_learner_;
  std::unique_ptr<CommandAliasing> command_aliasing_;
  std::unique_ptr<CorrectionLearning> correction_learning_;
  std::unique_ptr<GoalDecomposer> goal_decomposer_;
  std::unique_ptr<AmbiguityHandler> ambiguity_handler_;
  std::unique_ptr<IntegrationTestRunner> integration_tester_;
  // ==============================

  // === Phase 0 — Newly wired modules (built but not called) ===
  std::unique_ptr<SelfImprover> self_improver_;
  std::unique_ptr<CrossLanguageTransfer> cross_language_transfer_;
  std::unique_ptr<VerificationSandbox> verification_sandbox_;
  std::unique_ptr<PropertyTestSuite> property_test_suite_;
  // ===========================================================

  // === Phase 2+3 — Hypothesis pipeline + decay ===
  std::unique_ptr<HypothesisVerifier> hypothesis_verifier_;
  std::unique_ptr<NegativeKnowledge> negative_knowledge_;
  std::unique_ptr<DecayScheduler> decay_scheduler_;
  // ===============================================

  // === Web knowledge pipeline ===
  std::unique_ptr<WebSearcher> web_searcher_;
  std::unique_ptr<DeepVerifier> deep_verifier_;
  bool offline_mode_ = false;
  EngineConfig config_;

  // Research: search web docs, extract claims, deep-verify, store in graph
  void research_and_verify(const std::string &topic,
                           const std::string &language_hint = "");
  // Offline fallback: explore local SDK/stdlib without web
  void offline_explore();
  // Run the Python web_claim_extractor.py as subprocess
  std::string run_claim_extractor(const std::string &content,
                                  const std::string &url,
                                  const std::string &language);
  // Convert web-extracted JSON claim to DocClaim
  DocClaim web_claim_to_doc_claim(const json &j, const std::string &source_url);
  // Check internet connectivity
  bool has_internet();
  // ==============================

  // === Conversation context ===
  static constexpr size_t MAX_CONTEXT = 10;
  std::deque<Intent> conversation_history_;
  std::string last_topic_;
  std::unique_ptr<FrameworkLearner> framework_learner_;
  // ============================

  std::mutex experiment_mutex_;

  bool auto_mode_;
  bool verbose_{true};
  bool show_context_{false};
  std::atomic<bool> running_{false};
  std::atomic<bool> stopped_{false};
  std::string db_path_;
  std::string ollama_model_;

  // Internal: schedule micro-experiments to thread pool
  void schedule_experiment_on_pool(Experiment *exp);
  // Internal: process a completed experiment result
  void finish_experiment(const std::string &exp_id, Experiment *exp,
                         const Observation &obs,
                         const Observation &baseline_obs);
  // Internal: retry experiment with auto-value inference on usage errors
  bool retry_experiment_with_values(Experiment *exp, const std::string &exp_id,
                                    const Observation &failed_obs,
                                    Observation &out_obs);
  // Internal: parallel multi-language learning across all CPU cores
  void run_parallel_learning();
  // Internal: drain completed async learning results (non-blocking)
  void process_learning_results();
  // Internal: show learning progress on stdout
  void print_learning_progress();

  // Step 14: Pre-seed Python stdlib knowledge (200 facts)
  void seed_python_stdlib_knowledge();

  // Internal: convert intent to KnowledgeQuery (used by multiple cpp files)
  KnowledgeQuery query_from_intent(const Intent &intent);
  std::string resolve_pronoun(const std::string &ui);

  // Step 20: split process_user_request branches
  bool is_research_request(const std::string &ui) const;
  void handle_research(const std::string &ui);
  bool handle_question(const std::string &ui, const Intent &intent);
  void handle_action(const Intent &intent);

  // TUI renderer (optional, set via --tui flag)
  TuiRenderer *tui_renderer_ = nullptr;

  // === Async parallel learning state ===
  std::atomic<bool> parallel_learning_active_{false};
  std::atomic<int> parallel_tasks_started_{0};
  std::atomic<int> parallel_tasks_finished_{0};
  int parallel_total_tasks_{0};
  std::vector<std::pair<std::string, FunctionSignature>> parallel_results_;
  std::mutex parallel_result_mutex_;
  std::chrono::steady_clock::time_point parallel_learning_start_;
  int last_parallel_progress_printed_{0};
};

} // namespace neaigon