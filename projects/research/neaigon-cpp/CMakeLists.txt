cmake_minimum_required(VERSION 3.20)
project(neaigon
    VERSION 0.1.0
    DESCRIPTION "Personal Causal Outcome Engine"
    LANGUAGES CXX
)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)
cmake_policy(SET CMP0167 OLD)

# -------------------------------------------------------------------
# Dependencies — prefer system packages, fallback to FetchContent
# -------------------------------------------------------------------
find_package(spdlog REQUIRED)
find_package(GTest REQUIRED)

# SQLite3 (system)
find_path(SQLITE3_INCLUDE_DIR sqlite3.h)
find_library(SQLITE3_LIBRARY sqlite3)
if(SQLITE3_INCLUDE_DIR AND SQLITE3_LIBRARY)
    add_library(SQLite3::SQLite3 UNKNOWN IMPORTED)
    set_target_properties(SQLite3::SQLite3 PROPERTIES
        IMPORTED_LOCATION "${SQLITE3_LIBRARY}"
        INTERFACE_INCLUDE_DIRECTORIES "${SQLITE3_INCLUDE_DIR}"
    )
    message(STATUS "Found sqlite3: ${SQLITE3_LIBRARY}")
else()
    message(FATAL_ERROR "sqlite3 not found — install libsqlite3-dev")
endif()

# Boost.Graph (header-only; use FetchContent if not system)
find_package(Boost QUIET COMPONENTS graph)
if(NOT Boost_FOUND)
    message(STATUS "System Boost not found — fetching via FetchContent")
    include(FetchContent)
    FetchContent_Declare(
        Boost
        GIT_REPOSITORY https://github.com/boostorg/boost.git
        GIT_TAG boost-1.87.0
        GIT_SHALLOW TRUE
    )
    set(BOOST_INCLUDE_LIBRARIES "graph" CACHE STRING "")
    FetchContent_MakeAvailable(Boost)
    set(Boost_INCLUDE_DIRS ${boost_SOURCE_DIR})
    set(Boost_FOUND TRUE)
endif()

# nlohmann/json
find_path(nlohmann_json_INCLUDE_DIR json.hpp PATH_SUFFIXES nlohmann)
if(NOT nlohmann_json_INCLUDE_DIR)
    message(STATUS "nlohmann/json not found — fetching via FetchContent")
    include(FetchContent)
    FetchContent_Declare(
        nlohmann_json
        GIT_REPOSITORY https://github.com/nlohmann/json.git
        GIT_TAG v3.11.3
        GIT_SHALLOW TRUE
    )
    FetchContent_MakeAvailable(nlohmann_json)
else()
    add_library(nlohmann_json INTERFACE)
    target_include_directories(nlohmann_json INTERFACE "${nlohmann_json_INCLUDE_DIR}/..")
endif()

# yaml-cpp (optional — for config file parsing)
find_package(yaml-cpp QUIET)
if(NOT yaml-cpp_FOUND)
    message(STATUS "yaml-cpp not found — will not use YAML config (optional)")
    # Don't fetch; just set a dummy target if needed
    add_library(yaml-cpp INTERFACE IMPORTED)
endif()

# -------------------------------------------------------------------
# Sources
# -------------------------------------------------------------------
set(NEAGON_SOURCES
    src/main.cpp
    src/utils/logger.cpp
    src/utils/cli.cpp
    tests/benchmark_suite.cpp
    src/knowledge/causal_graph.cpp
    src/knowledge/pattern_memory.cpp
    src/knowledge/documentation_parser.cpp
    src/knowledge/experiment_queue.cpp
    src/knowledge/documentation_source.cpp
    src/knowledge/semantic_extractor.cpp
    src/knowledge/knowledge_acquisition_manager.cpp
    src/knowledge/web_searcher.cpp
    src/engine/sandbox.cpp
    src/engine/local_sandbox.cpp
    src/engine/planner.cpp
    src/engine/observer.cpp
    src/engine/cognitive_loop.cpp
    src/engine/cognitive_engine.cpp
    src/engine/cognitive_research.cpp
    src/engine/cognitive_knowledge.cpp
    src/engine/cognitive_experiments.cpp
    src/engine/language_interface.cpp
    src/engine/java_sandbox.cpp
    # Layer 4 — Advanced Autonomous Learning
    src/learning/llm_doc_parser.cpp
    src/learning/error_analyst.cpp
    src/learning/curriculum.cpp
    src/learning/sdk_explorer.cpp
    src/learning/counterfactual.cpp
    src/learning/pattern_miner.cpp
    src/learning/chain_learner.cpp
    src/learning/command_aliasing.cpp
    src/learning/correction_learning.cpp
    # Layer 5 — Conversational Interface & Interactive Refinement
    src/learning/trace_verbalizer.cpp
    src/learning/interactive_refiner.cpp
    # Code Assembly — Natural language code synthesis (Priority 1)
    src/learning/code_assembler.cpp
    # Goal Decomposition — Multi-step goal planning (P3)
    src/learning/goal_decomposer.cpp
    # Ambiguity Handler — Clarifying questions (P11)
    src/learning/ambiguity_handler.cpp
    # Integration Test Runner — curl-based API/service testing (P8)
    src/learning/integration_test_runner.cpp
    # Meta Layer — Self-Improvement & Meta-Causal Learning
    src/learning/meta_causal_graph.cpp
    # Threading — Parallel experiment execution
    src/engine/thread_pool.cpp
    # Cross-Language Pattern Transfer — Learn in one language, transfer to others
    src/learning/cross_language_transfer.cpp
    # Self-Improvement Loop — Code reflection, fix failures, regression test
    src/learning/self_improver.cpp
    # Property-Based Testing — Random inputs, invariant checks for code gen
    src/learning/property_test.cpp
    # Math Sandbox — Verified symbolic mathematics via SymPy
    src/engine/math_sandbox.cpp
    # Verification Sandbox — Z3 SMT solver for formal program verification
    src/engine/verification_sandbox.cpp
    # Phase 2 — Hypothesis pipeline + negative knowledge
    src/learning/hypothesis_verifier.cpp
    src/learning/negative_knowledge.cpp
    # Phase 3 — Confidence decay scheduler
    src/learning/decay_scheduler.cpp
    src/learning/deep_verifier.cpp
    src/learning/framework_learner.cpp
    # TUI — Interactive terminal dashboard
    src/ui/tui.cpp
)

set(NEAGON_HEADERS
    src/types.hpp
    src/utils/logger.hpp
    src/utils/cli.hpp
    src/knowledge/causal_graph.hpp
    src/knowledge/pattern_memory.hpp
    src/knowledge/documentation_parser.hpp
    src/knowledge/experiment_queue.hpp
    src/knowledge/documentation_source.hpp
    src/knowledge/semantic_extractor.hpp
    src/knowledge/knowledge_acquisition_manager.hpp
    src/knowledge/web_searcher.hpp
    src/engine/sandbox.hpp
    src/engine/planner.hpp
    src/engine/observer.hpp
    src/engine/cognitive_loop.hpp
    src/engine/language_interface.hpp
    src/engine/java_sandbox.hpp
    # Layer 4 — Advanced Autonomous Learning
    src/learning/llm_doc_parser.hpp
    src/learning/error_analyst.hpp
    src/learning/curriculum.hpp
    src/learning/sdk_explorer.hpp
    src/learning/counterfactual.hpp
    src/learning/pattern_miner.hpp
    src/learning/chain_learner.hpp
    src/learning/command_aliasing.hpp
    src/learning/correction_learning.hpp
    # Layer 5 — Conversational Interface & Interactive Refinement
    src/learning/trace_verbalizer.hpp
    src/learning/interactive_refiner.hpp
    # Code Assembly — Natural language code synthesis (Priority 1)
    src/learning/code_assembler.hpp
    # Goal Decomposition — Multi-step goal planning (P3)
    src/learning/goal_decomposer.hpp
    # Ambiguity Handler — Clarifying questions (P11)
    src/learning/ambiguity_handler.hpp
    # Integration Test Runner — curl-based API/service testing (P8)
    src/learning/integration_test_runner.hpp
    # Meta Layer — Self-Improvement & Meta-Causal Learning
    src/learning/meta_causal_graph.hpp
    # Threading — Parallel experiment execution
    src/engine/thread_pool.hpp
    # Cross-Language Pattern Transfer — Learn in one language, transfer to others
    src/learning/cross_language_transfer.hpp
    # Self-Improvement Loop — Code reflection, fix failures, regression test
    src/learning/self_improver.hpp
    # Property-Based Testing — Random inputs, invariant checks for code gen
    src/learning/property_test.hpp
    # Math Sandbox — Verified symbolic mathematics via SymPy
    src/engine/math_sandbox.hpp
    # Verification Sandbox — Z3 SMT solver for formal program verification
    src/engine/verification_sandbox.hpp
    # TUI — Interactive terminal dashboard
    src/ui/tui.hpp
)

add_executable(neaigon ${NEAGON_SOURCES} ${NEAGON_HEADERS})

target_include_directories(neaigon PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}/src
    ${CMAKE_CURRENT_SOURCE_DIR}/tests
    ${Boost_INCLUDE_DIRS}
)

target_link_libraries(neaigon PRIVATE
    spdlog::spdlog
    SQLite3::SQLite3
    nlohmann_json::nlohmann_json
)

# -------------------------------------------------------------------
# Tests
# -------------------------------------------------------------------
enable_testing()
add_subdirectory(tests)
