#include "engine/java_sandbox.hpp"
#include "engine/sandbox.hpp"
#include "types.hpp"
#include "utils/logger.hpp"
#include <filesystem>
#include <fstream>
#include <gtest/gtest.h>

using namespace neaigon;
namespace fs = std::filesystem;

// Initialize Logger before any tests
class LanguageSandboxEnvironment : public ::testing::Environment {
public:
  void SetUp() override { Logger::init(); }
};
::testing::Environment *const sandbox_env =
    ::testing::AddGlobalTestEnvironment(new LanguageSandboxEnvironment);

// ===================================================================
// PythonSandbox Tests
// ===================================================================
TEST(PythonSandboxTest, BasicExecution) {
  PythonSandbox py("/tmp/neaigon_test_py");
  if (!py.setup_environment()) {
    GTEST_SKIP() << "Python3 not available on this system";
  }

  Action action;
  action.command = "print('hello from neaigon')";
  action.timeout_seconds = 5;

  Observation obs = py.execute(action);
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("hello from neaigon") != std::string::npos)
      << "stdout was: " << obs.stdout_str;
}

TEST(PythonSandboxTest, InstallPackage) {
  PythonSandbox py("/tmp/neaigon_test_py_pkg");
  if (!py.setup_environment()) {
    GTEST_SKIP() << "Python3 not available on this system";
  }

  // Try installing a simple package (python-dotenv is small & reliable)
  bool installed = py.install_package("python-dotenv");
  EXPECT_TRUE(installed);

  // Verify the package is importable
  Action action;
  action.command = "from dotenv import load_dotenv\nprint('VERIFIED: dotenv')";
  action.timeout_seconds = 5;

  Observation obs = py.execute(action);
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("VERIFIED") != std::string::npos);
}

TEST(PythonSandboxTest, RunLinter) {
  PythonSandbox py("/tmp/neaigon_test_py_lint");
  if (!py.setup_environment()) {
    GTEST_SKIP() << "Python3 not available on this system";
  }

  // Test with valid Python code (syntax check only — pyflakes may not be
  // installed)
  std::string valid_code = "x = 1\nprint(x)\n";
  LintResult result = py.run_linter(valid_code);
  // Valid code should pass syntax check regardless of pyflakes availability
  // The linter falls back to py_compile if pyflakes is not installed
  EXPECT_TRUE(result.passed) << "Lint output: " << result.output;

  // Test with invalid Python code (bad indent)
  std::string invalid_code = "x = 1\n    print(x)\n"; // bad indent
  result = py.run_linter(invalid_code);
  EXPECT_FALSE(result.passed);
  EXPECT_FALSE(result.errors.empty());
}

TEST(PythonSandboxTest, LearnFunction) {
  PythonSandbox py("/tmp/neaigon_test_py_learn");
  if (!py.setup_environment()) {
    GTEST_SKIP() << "Python3 not available on this system";
  }

  // Learn a simple stdlib function
  FunctionSignature sig = py.learn_function("len");
  EXPECT_TRUE(sig.verified) << "len should be verifiable";
  EXPECT_EQ(sig.name, "len");
  EXPECT_GE(sig.confidence, 0.8);
  EXPECT_FALSE(sig.test_code.empty());
}

TEST(PythonSandboxTest, LearnSorted) {
  PythonSandbox py("/tmp/neaigon_test_py_sorted");
  if (!py.setup_environment()) {
    GTEST_SKIP() << "Python3 not available on this system";
  }

  // sorted() is a builtin function (no import needed), verifiable
  FunctionSignature sig = py.learn_function("sorted");
  EXPECT_TRUE(sig.verified) << "sorted should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

// ===================================================================
// CompilerSandbox Tests
// ===================================================================
TEST(CompilerSandboxTest, BasicCompilationAndRun) {
  CompilerSandbox cc("/tmp/neaigon_test_cc");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  Action action;
  action.command = "#include <iostream>\nint main() { std::cout << \"hello "
                   "neaigon\"; return 0; }\n";
  action.timeout_seconds = 10;

  Observation obs = cc.execute(action);
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("hello neaigon") != std::string::npos)
      << "stdout was: " << obs.stdout_str;
}

TEST(CompilerSandboxTest, CompileWithSanitizers) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_asan");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  std::string source = "#include <iostream>\nint main() { std::cout << "
                       "\"sanitizer test\"; return 0; }\n";

  Observation obs = cc.compile_with_flags(source, {"-fsanitize=address", "-g"});
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("sanitizer test") != std::string::npos);
}

TEST(CompilerSandboxTest, RunLinter) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_lint");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  // Valid C++ code should pass lint
  std::string valid_code = "#include <iostream>\nint main() { return 0; }\n";
  LintResult result = cc.run_linter(valid_code);
  EXPECT_TRUE(result.passed) << "Lint output: " << result.output;

  // Invalid C++ code should fail lint (contains `undefined_var`)
  std::string invalid_code =
      "#include <iostream>\nint main() { undefined_var; return 0; }\n";
  result = cc.run_linter(invalid_code);
  EXPECT_FALSE(result.passed);
  EXPECT_FALSE(result.errors.empty());
}

TEST(CompilerSandboxTest, LearnVectorPushBack) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_learn_vp");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  FunctionSignature sig = cc.learn_function("std::vector::push_back");
  EXPECT_TRUE(sig.verified) << "std::vector::push_back should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
  EXPECT_FALSE(sig.params.empty());
}

TEST(CompilerSandboxTest, LearnStdSort) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_learn_sort");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  FunctionSignature sig = cc.learn_function("std::sort");
  EXPECT_TRUE(sig.verified) << "std::sort should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

TEST(CompilerSandboxTest, LearnMakeShared) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_learn_ms");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  FunctionSignature sig = cc.learn_function("std::make_shared");
  EXPECT_TRUE(sig.verified) << "std::make_shared should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

TEST(CompilerSandboxTest, LearnAccumulate) {
  CompilerSandbox cc("/tmp/neaigon_test_cc_learn_acc");
  if (!cc.setup_environment()) {
    GTEST_SKIP() << "No C++ compiler available on this system";
  }

  FunctionSignature sig = cc.learn_function("std::accumulate");
  EXPECT_TRUE(sig.verified) << "std::accumulate should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

// ===================================================================
// RustSandbox Tests
// ===================================================================
TEST(RustSandboxTest, BasicExecution) {
  RustSandbox rs("/tmp/neaigon_test_rs");
  if (!rs.setup_environment()) {
    GTEST_SKIP() << "Rust/Cargo not available on this system";
  }

  Action action;
  action.command = "fn main() { println!(\"hello neaigon\"); }";
  action.timeout_seconds = 30;

  Observation obs = rs.execute(action);
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("hello neaigon") != std::string::npos)
      << "stdout was: " << obs.stdout_str;
}

TEST(RustSandboxTest, InstallPackage) {
  RustSandbox rs("/tmp/neaigon_test_rs_pkg");
  if (!rs.setup_environment()) {
    GTEST_SKIP() << "Rust/Cargo not available on this system";
  }

  bool installed = rs.install_package("serde_json");
  EXPECT_TRUE(installed);
}

TEST(RustSandboxTest, LearnVecPush) {
  RustSandbox rs("/tmp/neaigon_test_rs_learn");
  if (!rs.setup_environment()) {
    GTEST_SKIP() << "Rust/Cargo not available on this system";
  }

  FunctionSignature sig = rs.learn_function("Vec::push");
  EXPECT_TRUE(sig.verified) << "Vec::push should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
  EXPECT_FALSE(sig.test_code.empty());
}

TEST(RustSandboxTest, LearnStringFrom) {
  RustSandbox rs("/tmp/neaigon_test_rs_str");
  if (!rs.setup_environment()) {
    GTEST_SKIP() << "Rust/Cargo not available on this system";
  }

  FunctionSignature sig = rs.learn_function("String::from");
  EXPECT_TRUE(sig.verified) << "String::from should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

TEST(RustSandboxTest, RunLinter) {
  RustSandbox rs("/tmp/neaigon_test_rs_lint");
  if (!rs.setup_environment()) {
    GTEST_SKIP() << "Rust/Cargo not available on this system";
  }

  // Clippy requires Rust nightly or stable with clippy component
  // We'll just test that it doesn't crash
  std::string valid_code = "fn main() { let x = 1; println!(\"{}\", x); }\n";
  LintResult result = rs.run_linter(valid_code);
  // result.passed depends on clippy being installed - don't assert
  SUCCEED() << "Rust linter executed without crash, passed="
            << (result.passed ? "true" : "false");
}

// ===================================================================
// NodeSandbox Tests
// ===================================================================
TEST(NodeSandboxTest, BasicExecution) {
  NodeSandbox js("/tmp/neaigon_test_js");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  Action action;
  action.command = "console.log('hello neaigon');";
  action.timeout_seconds = 5;

  Observation obs = js.execute(action);
  EXPECT_EQ(obs.exit_code, 0);
  EXPECT_TRUE(obs.stdout_str.find("hello neaigon") != std::string::npos)
      << "stdout was: " << obs.stdout_str;
}

TEST(NodeSandboxTest, InstallPackage) {
  NodeSandbox js("/tmp/neaigon_test_js_pkg");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  bool installed = js.install_package("chalk");
  EXPECT_TRUE(installed);
}

TEST(NodeSandboxTest, EnsureTypeScript) {
  NodeSandbox js("/tmp/neaigon_test_js_ts");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  bool ts_ready = js.ensure_typescript();
  EXPECT_TRUE(ts_ready);

  // Verify tsconfig.json was created
  EXPECT_TRUE(fs::exists("/tmp/neaigon_test_js_ts/tsconfig.json"));
  EXPECT_TRUE(fs::exists("/tmp/neaigon_test_js_ts/node_modules/.bin/tsc"));
}

TEST(NodeSandboxTest, LearnArrayMap) {
  NodeSandbox js("/tmp/neaigon_test_js_learn");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  FunctionSignature sig = js.learn_function("Array.map");
  EXPECT_TRUE(sig.verified) << "Array.map should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
  EXPECT_FALSE(sig.test_code.empty());
}

TEST(NodeSandboxTest, LearnJSONStringify) {
  NodeSandbox js("/tmp/neaigon_test_js_json");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  FunctionSignature sig = js.learn_function("JSON.stringify");
  EXPECT_TRUE(sig.verified) << "JSON.stringify should be verifiable";
  EXPECT_GE(sig.confidence, 0.8);
}

TEST(NodeSandboxTest, RunLinter) {
  NodeSandbox js("/tmp/neaigon_test_js_lint");
  if (!js.setup_environment()) {
    GTEST_SKIP() << "Node.js not available on this system";
  }

  // Test with valid JS
  std::string valid_code = "const x = 1;\nconsole.log(x);\n";
  LintResult result = js.run_linter(valid_code);
  EXPECT_TRUE(result.passed) << "Lint output: " << result.output;

  // Test with invalid JS (syntax error — node --check should catch this)
  std::string invalid_code = "if (true) {\n  console.log('unbalanced'\n";
  result = js.run_linter(invalid_code);
  EXPECT_FALSE(result.passed);
  EXPECT_FALSE(result.errors.empty()) << "Lint output: " << result.output;
}

// ===================================================================
// SandboxManager Integration Tests
// ===================================================================
TEST(SandboxManagerTest, SandboxForLanguage) {
  SandboxManager mgr("/nonexistent");

  // Each language should return a non-null sandbox
  EXPECT_NE(mgr.sandbox_for_language("python"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("py"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("python3"), nullptr);

  EXPECT_NE(mgr.sandbox_for_language("cpp"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("c++"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("compiler"), nullptr);

  EXPECT_NE(mgr.sandbox_for_language("rust"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("rs"), nullptr);

  EXPECT_NE(mgr.sandbox_for_language("node"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("js"), nullptr);
  EXPECT_NE(mgr.sandbox_for_language("typescript"), nullptr);

  // Unknown language returns nullptr
  EXPECT_EQ(mgr.sandbox_for_language("golang"), nullptr);
  EXPECT_EQ(mgr.sandbox_for_language("swift"), nullptr);
}

TEST(SandboxManagerTest, RouteSystemCommands) {
  SandboxManager mgr("/nonexistent");
  Action action;
  action.command = "echo";
  action.args = {"hello"};
  action.timeout_seconds = 3;

  Observation obs = mgr.execute(action);
  // Should not crash regardless of sandbox availability
  EXPECT_TRUE(obs.exit_code == 0 || obs.exit_code == 127 ||
              obs.exit_code == -1);
}

TEST(SandboxManagerTest, SupportsLanguageFlag) {
  SandboxManager mgr("/nonexistent");

  auto *py = mgr.python_sandbox();
  ASSERT_NE(py, nullptr);
  EXPECT_TRUE(py->supports_language());

  auto *cc = mgr.compiler_sandbox();
  ASSERT_NE(cc, nullptr);
  EXPECT_TRUE(cc->supports_language());

  auto *rs = mgr.rust_sandbox();
  ASSERT_NE(rs, nullptr);
  EXPECT_TRUE(rs->supports_language());

  auto *js = mgr.node_sandbox();
  ASSERT_NE(js, nullptr);
  EXPECT_TRUE(js->supports_language());

  auto *java = mgr.java_sandbox();
  ASSERT_NE(java, nullptr);
  EXPECT_TRUE(java->supports_language());
}

// ===================================================================
// JavaSandbox Tests
// ===================================================================
TEST(JavaSandboxTest, IsJavaAvailable) {
  bool available = JavaSandbox::is_java_available();
  // This test just checks it doesn't crash - it may or may not find Java
  SUCCEED() << "JavaSandbox::is_java_available() returned "
            << (available ? "true" : "false");
}

TEST(JavaSandboxTest, SetupAndSupportsLanguage) {
  JavaSandbox java("/tmp/neaigon_test_java");
  bool ok = java.setup_environment();
  // If Java is available, expect setup to succeed
  if (!ok) {
    GTEST_SKIP() << "Java not available on this system";
  }
  EXPECT_TRUE(java.supports_language());
  EXPECT_EQ(java.name(), "java");
}

TEST(JavaSandboxTest, DiscoverStdlibFunctions) {
  JavaSandbox java("/tmp/neaigon_test_java_funcs");
  if (!java.setup_environment()) {
    GTEST_SKIP() << "Java not available on this system";
  }
  auto funcs = java.discover_stdlib_functions();
  EXPECT_GT(funcs.size(), 0);
  EXPECT_NE(std::find(funcs.begin(), funcs.end(), "java.lang.String.length"),
            funcs.end());
}
