#include "engine/sandbox.hpp"
#include "learning/code_assembler.hpp"
#include <gtest/gtest.h>
#include <spdlog/spdlog.h>

namespace neaigon {
namespace {

// ===================================================================
// Unit tests for CodeSpec parsing
// ===================================================================

TEST(CodeAssemblerTest, ParseSpecDetectsJava) {
  // Create a minimal sandbox for constructing the assembler
  // We test the static/self-contained parse_spec method independently
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("write a Java function that reverses a string");
  EXPECT_EQ(spec.language, "java");
  EXPECT_EQ(spec.name, "reverses");
  // Should infer String return type from "reverse"
  EXPECT_EQ(spec.return_type, "String");
  // Should infer a String param
  EXPECT_FALSE(spec.params.empty());
  EXPECT_EQ(spec.params[0].first, "String");
}

TEST(CodeAssemblerTest, ParseSpecDetectsPython) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec(
      "generate a python function called fib that calculates fibonacci");
  EXPECT_EQ(spec.language, "python");
  EXPECT_EQ(spec.name, "fib");
  EXPECT_EQ(spec.return_type, "int"); // "fibonacci" -> number -> int
}

TEST(CodeAssemblerTest, ParseSpecDetectsCpp) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("write a C++ function that sorts an array");
  EXPECT_EQ(spec.language, "cpp");
  // Should find function name
  EXPECT_FALSE(spec.name.empty());
  EXPECT_EQ(spec.return_type,
            "List<String>"); // "sort" and "array" -> List<String>
}

TEST(CodeAssemblerTest, ParseSpecDetectsRust) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("generate a rust function that reads a file");
  EXPECT_EQ(spec.language, "rust");
  EXPECT_EQ(spec.return_type, "String"); // "file"/"read file" -> String
}

TEST(CodeAssemblerTest, ParseSpecDetectsNode) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("create a nodejs function that validates an email");
  EXPECT_EQ(spec.language, "node");
  // "validates" becomes the function name, body_hint is " an email"
  // which defaults to String return type
  EXPECT_EQ(spec.return_type, "String");
  EXPECT_EQ(spec.name, "validates");
}

TEST(CodeAssemblerTest, ParseSpecWithCalledName) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec(
      "write a java function called reverseString that reverses a string");
  EXPECT_EQ(spec.language, "java");
  EXPECT_EQ(spec.name, "reverseString");
  EXPECT_EQ(spec.return_type, "String");
}

TEST(CodeAssemblerTest, ParseSpecWithNamedName) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("generate a python function named count_words that "
                            "counts words in a file");
  EXPECT_EQ(spec.language, "python");
  EXPECT_EQ(spec.name,
            "count_words"); // The regex only captures alphanumeric + underscore
  // "words" matches "word" first → String return type
  EXPECT_EQ(spec.return_type, "String");
}

TEST(CodeAssemblerTest, ParseSpecBodyHintExtraction) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("write a java function that reverses a string");
  EXPECT_FALSE(spec.body_hint.empty());
  // The name "reverses" consumes the verb, body hint is " a string"
  // After stripping leading " a ", we get "string"
  EXPECT_TRUE(spec.body_hint.find("string") != std::string::npos);
  EXPECT_EQ(spec.language, "java");
  EXPECT_EQ(spec.name, "reverses");
}

TEST(CodeAssemblerTest, ParseSpecDefaultReturnType) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto spec = ca.parse_spec("write a python function called doSomething");
  EXPECT_EQ(spec.language, "python");
  EXPECT_EQ(spec.name, "doSomething");
  // Default return type should be String when no hint matches
  EXPECT_EQ(spec.return_type, "String");
}

// ===================================================================
// Unit tests for code generation (not compilation)
// ===================================================================

TEST(CodeAssemblerTest, GenerateJavaSource) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  CodeSpec spec;
  spec.language = "java";
  spec.name = "reverse";
  spec.return_type = "String";
  spec.params.emplace_back("String", "input");
  spec.body_hint = "reverses a string";

  std::string source = ca.generate(spec);
  EXPECT_FALSE(source.empty());
  EXPECT_TRUE(source.find("class Reverse") != std::string::npos ||
              source.find("class reverse") != std::string::npos);
  EXPECT_TRUE(source.find("public static String") != std::string::npos);
  EXPECT_TRUE(source.find("reverse") != std::string::npos);
  EXPECT_TRUE(source.find("main(") != std::string::npos);
}

TEST(CodeAssemblerTest, GeneratePythonSource) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  CodeSpec spec;
  spec.language = "python";
  spec.name = "factorial";
  spec.return_type = "int";
  spec.params.emplace_back("int", "n");
  spec.body_hint = "calculates factorial";

  std::string source = ca.generate(spec);
  EXPECT_FALSE(source.empty());
  EXPECT_TRUE(source.find("def factorial") != std::string::npos);
  EXPECT_TRUE(source.find("__main__") != std::string::npos);
}

TEST(CodeAssemblerTest, GenerateCppSource) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  CodeSpec spec;
  spec.language = "cpp";
  spec.name = "sum";
  spec.return_type = "int";
  spec.params.emplace_back("int", "a");
  spec.params.emplace_back("int", "b");
  spec.body_hint = "sums two numbers";

  std::string source = ca.generate(spec);
  EXPECT_FALSE(source.empty());
  EXPECT_TRUE(source.find("int sum(") != std::string::npos);
  EXPECT_TRUE(source.find("#include <iostream>") != std::string::npos);
}

TEST(CodeAssemblerTest, GenerateRustSource) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  CodeSpec spec;
  spec.language = "rust";
  spec.name = "greet";
  spec.return_type = "String";
  spec.params.emplace_back("&str", "name");
  spec.body_hint = "greets a person";

  std::string source = ca.generate(spec);
  EXPECT_FALSE(source.empty());
  EXPECT_TRUE(source.find("fn greet(") != std::string::npos);
  EXPECT_TRUE(source.find("fn main()") != std::string::npos);
}

TEST(CodeAssemblerTest, GenerateNodeSource) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  CodeSpec spec;
  spec.language = "node";
  spec.name = "double";
  spec.return_type = "number";
  spec.params.emplace_back("number", "x");
  spec.body_hint = "doubles a number";

  std::string source = ca.generate(spec);
  EXPECT_FALSE(source.empty());
  EXPECT_TRUE(source.find("function double(") != std::string::npos);
  EXPECT_TRUE(source.find("console.log") != std::string::npos);
}

// ===================================================================
// Unit tests for spec language-agnostic features
// ===================================================================

TEST(CodeAssemblerTest, SanitizeName) {
  EXPECT_EQ(CodeAssembler::sanitize_name("reverse-string", false),
            "reverse_string");
  EXPECT_EQ(CodeAssembler::sanitize_name("reverse-string", true),
            "ReverseString");
  EXPECT_EQ(CodeAssembler::sanitize_name("hello world", false), "hello_world");
  EXPECT_EQ(CodeAssembler::sanitize_name("hello world", true), "HelloWorld");
  EXPECT_EQ(CodeAssembler::sanitize_name("reverseString", true),
            "ReverseString");
  EXPECT_EQ(CodeAssembler::sanitize_name("123bad", false), "f123bad");
  EXPECT_EQ(CodeAssembler::sanitize_name("", true), "Main");
  EXPECT_EQ(CodeAssembler::sanitize_name("", false), "main");
}

TEST(CodeAssemblerTest, InferReturnType) {
  // Access via default static methods exposed through public API
  // Use parse_spec which calls infer_return_type internally
}

TEST(CodeAssemblerTest, ListTemplates) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  auto templates = ca.list_templates();
  EXPECT_FALSE(templates.empty());
  EXPECT_TRUE(templates.size() >= 5); // At least 5 language templates

  // Check that each language has at least one template
  bool has_java = false, has_python = false, has_cpp = false;
  bool has_rust = false, has_node = false;
  for (const auto &t : templates) {
    if (t.find("[java/") != std::string::npos)
      has_java = true;
    if (t.find("[python/") != std::string::npos)
      has_python = true;
    if (t.find("[cpp/") != std::string::npos)
      has_cpp = true;
    if (t.find("[rust/") != std::string::npos)
      has_rust = true;
    if (t.find("[node/") != std::string::npos)
      has_node = true;
  }
  EXPECT_TRUE(has_java);
  EXPECT_TRUE(has_python);
  EXPECT_TRUE(has_cpp);
  EXPECT_TRUE(has_rust);
  EXPECT_TRUE(has_node);
}

TEST(CodeAssemblerTest, SupportsLanguage) {
  SandboxManager sb("/tmp/fake_rootfs");
  CodeAssembler ca(sb);

  EXPECT_TRUE(ca.supports_language("java"));
  EXPECT_TRUE(ca.supports_language("python"));
  EXPECT_TRUE(ca.supports_language("cpp"));
  EXPECT_TRUE(ca.supports_language("rust"));
  EXPECT_TRUE(ca.supports_language("node"));
  EXPECT_FALSE(ca.supports_language("ruby"));
  EXPECT_FALSE(ca.supports_language("go"));
}

TEST(CodeAssemblerTest, CodeSpecJsonRoundtrip) {
  CodeSpec spec;
  spec.language = "java";
  spec.name = "reverse";
  spec.return_type = "String";
  spec.params.emplace_back("String", "input");
  spec.body_hint = "reverses a string";
  spec.raw_text = "write a java function that reverses a string";

  json j = spec.to_json();
  CodeSpec restored = CodeSpec::from_json(j);

  EXPECT_EQ(restored.language, spec.language);
  EXPECT_EQ(restored.name, spec.name);
  EXPECT_EQ(restored.return_type, spec.return_type);
  EXPECT_EQ(restored.body_hint, spec.body_hint);
  EXPECT_EQ(restored.raw_text, spec.raw_text);
  ASSERT_EQ(restored.params.size(), spec.params.size());
  EXPECT_EQ(restored.params[0].first, spec.params[0].first);
  EXPECT_EQ(restored.params[0].second, spec.params[0].second);
}

} // namespace
} // namespace neaigon