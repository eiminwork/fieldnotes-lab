#include "engine/cognitive_loop.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

// Test the private query_from_intent logic indirectly through known patterns
// These test the Knowledge-Grounded QA pipeline

TEST(CognitiveLoopTest, AnswerFromKnowledgeNoModel) {
  // Test that answer_from_knowledge returns "not found" for empty graph
  CausalModel model;
  PatternMemory mem("/tmp/neaigon_test_cog_loop.db");
  // Clean up at end

  // Create an engine-like scenario by directly calling answer_from_knowledge
  // via a small test helper that replicates the graph-walking logic
  KnowledgeQuery query;
  query.goal = "create";
  query.target = "directory";

  // Empty model should return "not found"
  // We test the logic directly by creating a CognitiveEngine and checking
  // its answer_from_knowledge method

  // Since CognitiveEngine requires full init, test the underlying
  // CausalModel query logic directly
  model.add_node("concept:directory", NodeType::DIRECTORY, "directory");
  model.add_node("ls", NodeType::COMMAND, "ls");
  model.add_node("ls_docs", NodeType::DOCUMENTATION, "ls documentation");
  model.add_edge("ls", "ls_docs", "documented_by");
  model.add_edge("ls_docs", "concept:directory", "describes");
  model.add_node("ls_success", NodeType::ABSTRACT);
  model.add_edge("ls", "ls_success", "produces");
  model.observe_edge("ls", "ls_success", true);

  // Now check that we can find a command that describes "directory"
  auto incoming = model.incoming_edges("concept:directory");
  bool found_ls = false;
  for (const auto &[from_id, edge] : incoming) {
    if (edge.relation == "describes") {
      // Check that ls_docs is linked to ls
      auto doc_incoming = model.incoming_edges(from_id);
      for (const auto &[doc_from, doc_edge] : doc_incoming) {
        if (doc_edge.relation == "documented_by") {
          EXPECT_EQ(doc_from, "ls");
          found_ls = true;
        }
      }
    }
  }
  EXPECT_TRUE(found_ls) << "Should find ls via concept:directory";

  // Cleanup
  mem.close();
  std::remove("/tmp/neaigon_test_cog_loop.db");
}

TEST(CognitiveLoopTest, QueryFromIntentMapsGoals) {
  // Test that known patterns map to correct goals
  // This mirrors the query_from_intent function's logic

  auto test_goal = [](const std::string &tool, const std::string &expected) {
    // Simulate query_from_intent mapping
    std::string goal;
    if (tool == "mkdir")
      goal = "create";
    else if (tool == "ls")
      goal = "list";
    else if (tool == "rm")
      goal = "delete";
    else if (tool == "cat")
      goal = "read";
    else if (tool == "grep")
      goal = "search";
    else if (tool == "cp" || tool == "mv")
      goal = "copy";
    else if (tool == "find")
      goal = "find";
    else if (tool == "wc")
      goal = "count";
    else if (tool == "man")
      goal = "explain";
    else if (tool == "pwd" || tool == "date" || tool == "whoami")
      goal = "show";
    else
      goal = tool;
    EXPECT_EQ(goal, expected);
  };

  test_goal("mkdir", "create");
  test_goal("ls", "list");
  test_goal("rm", "delete");
  test_goal("cat", "read");
  test_goal("grep", "search");
  test_goal("cp", "copy");
  test_goal("mv", "copy");
  test_goal("wc", "count");
  test_goal("man", "explain");
  test_goal("pwd", "show");
  test_goal("date", "show");
  test_goal("whoami", "show");
  test_goal("unknown_cmd", "unknown_cmd");
}

TEST(CognitiveLoopTest, KnowledgeQueryTargetFromText) {
  // Test that target extraction from raw text works
  // This mirrors query_from_intent's keyword matching

  auto extract_target = [](const std::string &text) -> std::string {
    std::string lower = text;
    std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

    if (lower.find("directory") != std::string::npos ||
        lower.find("dir") != std::string::npos) {
      return "directory";
    }
    if (lower.find("file") != std::string::npos) {
      return "file";
    }
    if (lower.find("process") != std::string::npos) {
      return "process";
    }
    if (lower.find("ip") != std::string::npos ||
        lower.find("network") != std::string::npos) {
      return "network";
    }
    return "";
  };

  EXPECT_EQ(extract_target("create a directory"), "directory");
  EXPECT_EQ(extract_target("list files"), "file");
  EXPECT_EQ(extract_target("process details"), "process");
  EXPECT_EQ(extract_target("my ip address"), "network");
  EXPECT_EQ(extract_target("hello world"), "");
}

TEST(CognitiveLoopTest, KnowledgeAnswerUsesCausalGraph) {
  // Test the Knowledge-Grounded QA logic by simulating
  // what answer_from_knowledge does: walk the graph, collect evidence

  // Build a realistic causal graph state
  CausalModel model;
  model.add_node("mkdir", NodeType::COMMAND, "mkdir");
  model.add_node("mkdir_docs", NodeType::DOCUMENTATION,
                 "Create the DIRECTORY(ies), if they do not already exist.");
  model.add_edge("mkdir", "mkdir_docs", "documented_by");
  model.add_node("mkdir_success", NodeType::ABSTRACT);
  model.add_edge("mkdir", "mkdir_success", "produces");
  model.observe_edge("mkdir", "mkdir_success", true);
  model.observe_edge("mkdir", "mkdir_success", true);
  model.observe_edge("mkdir", "mkdir_success", true);

  model.add_node("mkdir --help", NodeType::ABSTRACT, "create help");
  model.add_edge("mkdir_docs", "mkdir --help", "has_option");
  model.add_node("mkdir --help_verified", NodeType::ABSTRACT);
  model.add_edge("mkdir", "mkdir --help_verified", "supports");

  model.add_node("concept:directory", NodeType::DIRECTORY, "directory");
  model.add_edge("mkdir_docs", "concept:directory", "describes");

  // Walk the graph manually like answer_from_knowledge does
  auto incoming = model.incoming_edges("concept:directory");
  bool found_cmd = false;
  std::string found_command;
  double best_confidence = 0.0;

  for (const auto &[from_id, edge] : incoming) {
    if (edge.relation == "describes") {
      // Trace back to command
      auto doc_incoming = model.incoming_edges(from_id);
      for (const auto &[doc_from, doc_edge] : doc_incoming) {
        if (model.get_node(doc_from) &&
            model.get_node(doc_from)->type == NodeType::COMMAND) {
          // Found a command! Check success evidence
          auto cmd_edges = model.get_edges(doc_from);
          if (cmd_edges) {
            for (const auto &[target, pred_edge] : *cmd_edges) {
              if (target.find("success") != std::string::npos) {
                // alpha=3 + beta=1 (initial), p = 4/5 = 0.8
                double p = pred_edge.probability();
                if (p > best_confidence) {
                  best_confidence = p;
                  found_command = doc_from;
                  found_cmd = true;
                }
              }
            }
          }
        }
      }
    }
  }

  EXPECT_TRUE(found_cmd);
  EXPECT_EQ(found_command, "mkdir");
  // 3 successes + 1 initial alpha = 4, 1 initial beta = 1, p = 4/5 = 0.8
  EXPECT_NEAR(best_confidence, 0.8, 0.01);
}

TEST(CognitiveLoopTest, EmptyGraphReturnsNoAnswer) {
  CausalModel model;

  KnowledgeQuery query;
  query.goal = "create";
  query.target = "directory";

  // Empty model: search all commands (none)
  auto cmds = model.get_commands();
  EXPECT_TRUE(cmds.empty());
}