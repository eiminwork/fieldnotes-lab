#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/ambiguity_handler.hpp"
#include <gtest/gtest.h>

namespace neaigon {
namespace {

TEST(AmbiguityHandlerTest, DetectsAmbiguousBuild) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto result = ah.check("build a URL shortener");
  EXPECT_TRUE(result.is_ambiguous);
  EXPECT_FALSE(result.questions.empty());
  EXPECT_GT(result.ambiguity_score, 0.0);
}

TEST(AmbiguityHandlerTest, DetectsAmbiguousCreate) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto result = ah.check("create something");
  EXPECT_TRUE(result.is_ambiguous);
}

TEST(AmbiguityHandlerTest, NotAmbiguousWhenSpecified) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto result = ah.check("write a Python function that reverses a string");
  EXPECT_FALSE(result.is_ambiguous); // Python is a specified language
  EXPECT_TRUE(result.questions.empty());
}

TEST(AmbiguityHandlerTest, DetectsAmbiguousLanguage) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto result = ah.check("build an app");
  // "build" matches the project_type pattern, no common option specified
  EXPECT_TRUE(result.is_ambiguous);
  EXPECT_FALSE(result.questions.empty());
}

TEST(AmbiguityHandlerTest, ResolveAddsClarifications) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto resolved = ah.resolve("build a URL shortener", {"CLI tool"});
  EXPECT_TRUE(resolved.find("CLI tool") != std::string::npos);
  EXPECT_TRUE(resolved.find("build a URL shortener") != std::string::npos);
}

TEST(AmbiguityHandlerTest, ListPatterns) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  auto patterns = ah.list_patterns();
  EXPECT_EQ(patterns.size(), 11); // 11 built-in patterns
}

TEST(AmbiguityHandlerTest, CheckIntentWorks) {
  CausalModel model;
  PatternMemory mem(":memory:");
  AmbiguityHandler ah(model, mem);

  Intent intent;
  intent.type = "action";
  intent.tool = "build";
  intent.raw_text = "build something";

  auto result = ah.check_intent(intent);
  EXPECT_TRUE(result.is_ambiguous);
}

} // namespace
} // namespace neaigon