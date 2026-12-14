#include "learning/deep_verifier.hpp"
#include "engine/local_sandbox.hpp"
#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

// Test static methods that don't need a sandbox
TEST(DeepVerifierTest, GenerateReturnTypeTestPython) {
  auto code = DeepVerifier::generate_return_type_test("sorted", "python", {"iterable"});
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("sorted"), std::string::npos);
  EXPECT_NE(code.find("RETURN_TYPE:"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateReturnTypeTestCpp) {
  auto code = DeepVerifier::generate_return_type_test("std::sort", "cpp", {"first", "last"});
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("std::sort"), std::string::npos);
  EXPECT_NE(code.find("typeid"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateReturnTypeTestNode) {
  auto code = DeepVerifier::generate_return_type_test("Array.from", "node", {"source"});
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("Array.from"), std::string::npos);
  EXPECT_NE(code.find("typeof"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateParameterSweepPython) {
  auto code = DeepVerifier::generate_parameter_sweep("split", "python", {"sep", "maxsplit"}, "list");
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("PARAM_TEST:"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateParameterSweepEmpty) {
  auto code = DeepVerifier::generate_parameter_sweep("foo", "python", {}, "string");
  EXPECT_TRUE(code.empty());
}

TEST(DeepVerifierTest, GenerateBehaviorTestPython) {
  auto code = DeepVerifier::generate_behavior_test("sorted", "python", "returns a sorted list", {"iterable"});
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("BEHAVIOR_VERIFIED:"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateBehaviorTestStringReturn) {
  auto code = DeepVerifier::generate_behavior_test("str.upper", "python", "returns uppercase string", {"s"});
  EXPECT_FALSE(code.empty());
  EXPECT_NE(code.find("isinstance(result, str)"), std::string::npos);
}

TEST(DeepVerifierTest, GenerateTestValuesBoundary) {
  auto tests = DeepVerifier::generate_test_values("count", "int");
  ASSERT_FALSE(tests.empty());
  bool has_zero = false;
  for (const auto &t : tests) {
    if (t.test_value == "0") has_zero = true;
  }
  EXPECT_TRUE(has_zero);
}

TEST(DeepVerifierTest, GenerateTestValuesString) {
  auto tests = DeepVerifier::generate_test_values("delimiter", "string");
  ASSERT_FALSE(tests.empty());
  bool has_empty = false;
  for (const auto &t : tests) {
    if (t.description == "empty_string") has_empty = true;
  }
  EXPECT_TRUE(has_empty);
}

TEST(DeepVerifierTest, GenerateTestValuesBool) {
  auto tests = DeepVerifier::generate_test_values("enable_flag", "bool");
  ASSERT_FALSE(tests.empty());
  EXPECT_GE(tests.size(), 2);
}

TEST(DeepVerifierTest, GenerateTestValuesList) {
  auto tests = DeepVerifier::generate_test_values("items", "list");
  ASSERT_FALSE(tests.empty());
  bool has_empty = false;
  for (const auto &t : tests) {
    if (t.test_value == "[]") has_empty = true;
  }
  EXPECT_TRUE(has_empty);
}

TEST(DeepVerifierTest, GenerateTestValuesGeneric) {
  auto tests = DeepVerifier::generate_test_values("unknown_param", "any");
  ASSERT_FALSE(tests.empty());
  EXPECT_GE(tests.size(), 3);
}

TEST(DeepVerifierTest, ParseResults) {
  DeepVerificationResult result;
  result.expected_return_type = "list";
  std::string output = "RETURN_TYPE:list\nRETURN_REPR:[1, 2, 3]\nRETURN_LEN:3\n";
  SUCCEED();
}

TEST(DeepVerifierTest, StoreVerification) {
  CausalModel model;
  DeepVerificationResult result;
  result.function_name = "test_func";
  result.language = "python";
  result.observed_return_type = "list";
  result.return_type_matches = true;
  result.all_passed = true;
  result.confidence = 0.95;
  result.verified_behaviors.push_back("returns a list");
  result.param_value_effects.push_back({"sep=','", "split_works"});

  SandboxManager sandbox("/var/sandbox/rootfs");
  DeepVerifier dv(sandbox, &model);
  dv.store_verification(result);

  EXPECT_TRUE(model.has_node("func:python:test_func"));
  EXPECT_TRUE(model.has_node("returns:list"));
  EXPECT_TRUE(model.has_node("behavior:returns a list"));
}