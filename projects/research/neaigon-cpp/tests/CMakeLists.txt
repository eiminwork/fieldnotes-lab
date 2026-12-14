# Unit tests for neaigon components

# --- test for CausalGraph ---
add_executable(test_causal_graph
    test_causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
)
target_link_libraries(test_causal_graph PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_causal_graph PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_causal_graph COMMAND test_causal_graph)

# --- test for DocumentationParser ---
add_executable(test_documentation_parser
    test_documentation_parser.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_parser.cpp
)
target_link_libraries(test_documentation_parser PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_documentation_parser PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_documentation_parser COMMAND test_documentation_parser)

# --- test for PatternMemory ---
add_executable(test_pattern_memory
    test_pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
)
target_link_libraries(test_pattern_memory PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_pattern_memory PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_pattern_memory COMMAND test_pattern_memory)

# --- test for CausalModel Persistence ---
add_executable(test_causal_persistence
    test_causal_persistence.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
)
target_link_libraries(test_causal_persistence PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_causal_persistence PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_causal_persistence COMMAND test_causal_persistence)

# --- test for Planner ---
add_executable(test_planner
    test_planner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/planner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/curriculum.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/negative_knowledge.cpp
)
target_link_libraries(test_planner PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_planner PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_planner COMMAND test_planner)

# --- test for Observer ---
add_executable(test_observer
    test_observer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_parser.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/observer.cpp
)
target_link_libraries(test_observer PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_observer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_observer COMMAND test_observer)

# --- test for ExperimentQueue ---
add_executable(test_experiment_queue
    test_experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
)
target_link_libraries(test_experiment_queue PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json)
target_include_directories(test_experiment_queue PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_experiment_queue COMMAND test_experiment_queue)

# --- test for Types (JSON serialization) ---
add_executable(test_types
    test_types.cpp
)
target_link_libraries(test_types PRIVATE GTest::gtest GTest::gtest_main nlohmann_json::nlohmann_json)
target_include_directories(test_types PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_types COMMAND test_types)

# --- test for Logger ---
add_executable(test_logger
    test_logger.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/utils/logger.cpp
)
target_link_libraries(test_logger PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog)
target_include_directories(test_logger PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_logger COMMAND test_logger)

# --- test for CognitiveLoop ---
add_executable(test_cognitive_loop
    test_cognitive_loop.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
)
target_link_libraries(test_cognitive_loop PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_cognitive_loop PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_cognitive_loop COMMAND test_cognitive_loop)

# --- test for Sandbox ---
add_executable(test_sandbox
    test_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_sandbox PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json)
target_include_directories(test_sandbox PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_sandbox COMMAND test_sandbox)

# --- test for Language Sandboxes (Layer 2) ---
add_executable(test_language_sandboxes
    test_language_sandboxes.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/utils/logger.cpp
)
target_link_libraries(test_language_sandboxes PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json)
target_include_directories(test_language_sandboxes PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_language_sandboxes COMMAND test_language_sandboxes)

# --- test for Knowledge Acquisition (Layer 3) ---
add_executable(test_knowledge_acquisition
    test_knowledge_acquisition.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_parser.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_source.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/semantic_extractor.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/knowledge_acquisition_manager.cpp
)
target_link_libraries(test_knowledge_acquisition PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_knowledge_acquisition PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_knowledge_acquisition COMMAND test_knowledge_acquisition)

# --- test for Layer 5: TraceVerbalizer + InteractiveRefiner ---
add_executable(test_trace_verbalizer
    test_trace_verbalizer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/trace_verbalizer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/interactive_refiner.cpp
)
target_link_libraries(test_trace_verbalizer PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_trace_verbalizer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_trace_verbalizer COMMAND test_trace_verbalizer)

# --- test for IntegrationTestRunner (P8) ---
add_executable(test_integration_test_runner
    test_integration_test_runner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/integration_test_runner.cpp
)
target_link_libraries(test_integration_test_runner PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json)
target_include_directories(test_integration_test_runner PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_integration_test_runner COMMAND test_integration_test_runner)

# --- test for AmbiguityHandler (P11) ---
add_executable(test_ambiguity_handler
    test_ambiguity_handler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/ambiguity_handler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
)
target_link_libraries(test_ambiguity_handler PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_ambiguity_handler PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_ambiguity_handler COMMAND test_ambiguity_handler)

# --- test for GoalDecomposer (P3) ---
add_executable(test_goal_decomposer
    test_goal_decomposer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/goal_decomposer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
)
target_link_libraries(test_goal_decomposer PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_goal_decomposer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_goal_decomposer COMMAND test_goal_decomposer)

# --- test for CodeAssembler (Priority 1) ---
add_executable(test_code_assembler
    test_code_assembler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/code_assembler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/property_test.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
)
target_link_libraries(test_code_assembler PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_code_assembler PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_code_assembler COMMAND test_code_assembler)

# --- test for Deep Modules (v7.1 enhanced): DecayScheduler, NegativeKnowledge, HypothesisVerifier, Curriculum, ChainLearner ---
add_executable(test_deep_modules
    test_deep_modules.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/decay_scheduler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/negative_knowledge.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/hypothesis_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/curriculum.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/chain_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_deep_modules PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_deep_modules PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_deep_modules COMMAND test_deep_modules)

# --- test for Meta Layer: MetaCausalGraph ---
add_executable(test_meta_causal_graph
    test_meta_causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/meta_causal_graph.cpp
)
target_link_libraries(test_meta_causal_graph PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_meta_causal_graph PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_meta_causal_graph COMMAND test_meta_causal_graph)

# ===================================================================
# Phase 0.1 — New test suites for previously untested components
# ===================================================================

# --- test for DeepVerifier ---
add_executable(test_deep_verifier
    test_deep_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/deep_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_deep_verifier PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_deep_verifier PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_deep_verifier COMMAND test_deep_verifier)

# --- test for WebSearcher ---
add_executable(test_web_searcher
    test_web_searcher.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/web_searcher.cpp
)
target_link_libraries(test_web_searcher PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json)
target_include_directories(test_web_searcher PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_web_searcher COMMAND test_web_searcher)

# --- test for FrameworkLearner ---
add_executable(test_framework_learner
    test_framework_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/web_searcher.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/framework_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/error_analyst.cpp
)
target_link_libraries(test_framework_learner PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_framework_learner PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_framework_learner COMMAND test_framework_learner)

# --- test for SemanticExtractor ---
add_executable(test_semantic_extractor
    test_semantic_extractor.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/semantic_extractor.cpp
)
target_link_libraries(test_semantic_extractor PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_semantic_extractor PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_semantic_extractor COMMAND test_semantic_extractor)

# --- test for SelfImprover ---
add_executable(test_self_improver
    test_self_improver.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/code_assembler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/property_test.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/error_analyst.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/self_improver.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_self_improver PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_self_improver PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_self_improver COMMAND test_self_improver)

# --- test for SDKExplorer ---
add_executable(test_sdk_explorer
    test_sdk_explorer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/sdk_explorer.cpp
)
target_link_libraries(test_sdk_explorer PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_sdk_explorer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_sdk_explorer COMMAND test_sdk_explorer)

# --- test for Curriculum ---
add_executable(test_curriculum
    test_curriculum.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/curriculum.cpp
)
target_link_libraries(test_curriculum PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_curriculum PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_curriculum COMMAND test_curriculum)

# --- test for CrossLanguageTransfer ---
add_executable(test_cross_language_transfer
    test_cross_language_transfer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/cross_language_transfer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_cross_language_transfer PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_cross_language_transfer PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_cross_language_transfer COMMAND test_cross_language_transfer)

# --- test for CounterfactualEngine ---
add_executable(test_counterfactual
    test_counterfactual.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/counterfactual.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/curriculum.cpp
)
target_link_libraries(test_counterfactual PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_counterfactual PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_counterfactual COMMAND test_counterfactual)

# --- test for ChainLearner ---
add_executable(test_chain_learner
    test_chain_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/chain_learner.cpp
)
target_link_libraries(test_chain_learner PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_chain_learner PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_chain_learner COMMAND test_chain_learner)

# --- test for CommandAliasing ---
add_executable(test_command_aliasing
    test_command_aliasing.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/command_aliasing.cpp
)
target_link_libraries(test_command_aliasing PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_command_aliasing PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_command_aliasing COMMAND test_command_aliasing)

# --- test for NegativeKnowledge ---
add_executable(test_negative_knowledge
    test_negative_knowledge.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/negative_knowledge.cpp
)
target_link_libraries(test_negative_knowledge PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_negative_knowledge PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_negative_knowledge COMMAND test_negative_knowledge)

# --- test for DecayScheduler ---
add_executable(test_decay_scheduler
    test_decay_scheduler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/decay_scheduler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
)
target_link_libraries(test_decay_scheduler PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_decay_scheduler PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_decay_scheduler COMMAND test_decay_scheduler)

# --- Step 13: Benchmark Suite ---
add_executable(benchmark_suite
    benchmark_main.cpp
    benchmark_suite.cpp
    benchmark_suite.hpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/utils/logger.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/utils/cli.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_parser.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/experiment_queue.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/documentation_source.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/semantic_extractor.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/knowledge_acquisition_manager.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/web_searcher.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/planner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/observer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/cognitive_loop.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/cognitive_engine.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/cognitive_research.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/cognitive_knowledge.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/cognitive_experiments.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/language_interface.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/math_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/verification_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/thread_pool.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/llm_doc_parser.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/error_analyst.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/curriculum.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/sdk_explorer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/counterfactual.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/pattern_miner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/chain_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/command_aliasing.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/correction_learning.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/trace_verbalizer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/interactive_refiner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/code_assembler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/goal_decomposer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/ambiguity_handler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/integration_test_runner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/meta_causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/cross_language_transfer.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/self_improver.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/property_test.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/hypothesis_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/negative_knowledge.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/decay_scheduler.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/deep_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/framework_learner.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/ui/tui.cpp
)
target_link_libraries(benchmark_suite PRIVATE spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(benchmark_suite PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src ${CMAKE_CURRENT_SOURCE_DIR}/..)
add_test(NAME benchmark_suite COMMAND benchmark_suite)

# --- test for HypothesisVerifier ---
add_executable(test_hypothesis_verifier
    test_hypothesis_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/pattern_memory.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/learning/hypothesis_verifier.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/local_sandbox.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/engine/java_sandbox.cpp
)
target_link_libraries(test_hypothesis_verifier PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_hypothesis_verifier PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_hypothesis_verifier COMMAND test_hypothesis_verifier)

# --- Step 18: Hallucination Benchmark ---
add_executable(test_hallucination_benchmark
    test_hallucination_benchmark.cpp
    ${CMAKE_CURRENT_SOURCE_DIR}/../src/knowledge/causal_graph.cpp
)
target_link_libraries(test_hallucination_benchmark PRIVATE GTest::gtest GTest::gtest_main spdlog::spdlog nlohmann_json::nlohmann_json SQLite3::SQLite3)
target_include_directories(test_hallucination_benchmark PRIVATE ${CMAKE_CURRENT_SOURCE_DIR}/../src)
add_test(NAME test_hallucination_benchmark COMMAND test_hallucination_benchmark)
