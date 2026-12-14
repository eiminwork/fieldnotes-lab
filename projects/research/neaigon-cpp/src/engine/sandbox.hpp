#pragma once

#include "types.hpp"
#include <functional>
#include <memory>
#include <string>
#include <vector>

namespace neaigon {

// Forward declarations
class JavaSandbox;
class LocalSandbox;

// -------------------------------------------------------------------
// Result of a lint / check operation
// -------------------------------------------------------------------
struct LintResult {
  bool passed = false;
  std::string output;
  std::vector<std::string> warnings;
  std::vector<std::string> errors;
};

// -------------------------------------------------------------------
// Result of learning a language function/method signature
// -------------------------------------------------------------------
struct FunctionSignature {
  std::string name;
  std::string return_type;
  std::string params;
  std::string doc_summary;
  bool verified = false;
  std::string test_code;
  double confidence = 0.0;
};

// -------------------------------------------------------------------
// Abstract sandbox interface
// -------------------------------------------------------------------
class Sandbox {
public:
  virtual ~Sandbox() = default;
  virtual Observation execute(const Action &action) = 0;
  virtual std::string name() const = 0;
  virtual bool setup_environment() { return true; }
  virtual bool is_isolated() const { return true; }
  virtual bool supports_language() const { return false; }
  virtual bool install_package(const std::string &package_name) {
    return false;
  }
  virtual LintResult run_linter(const std::string &source) { return {}; }
  virtual Observation run_tests(const std::string &test_filter = "") {
    return {};
  }
  virtual FunctionSignature learn_function(const std::string &function_name) {
    return {};
  }
};

// -------------------------------------------------------------------
// ChrootSandbox
// -------------------------------------------------------------------
class ChrootSandbox : public Sandbox {
public:
  explicit ChrootSandbox(std::string rootfs = "/var/sandbox/rootfs",
                         std::string workdir = "/tmp");
  Observation execute(const Action &action) override;
  std::string name() const override { return "chroot"; }
  bool setup_environment() override;
  bool is_isolated() const override;

private:
  std::string rootfs_;
  std::string workdir_;
  bool isolation_verified_ = false;
  std::string capture_output(int pipe_fd);
  bool try_isolate();
};

// -------------------------------------------------------------------
// DockerSandbox
// -------------------------------------------------------------------
class DockerSandbox : public Sandbox {
public:
  explicit DockerSandbox(std::string image = "ubuntu:22.04");
  Observation execute(const Action &action) override;
  std::string name() const override { return "docker"; }
  bool setup_environment() override;
  bool is_isolated() const override { return true; }
  static bool ensure_image(const std::string &image);

private:
  std::string image_;
  bool ready_ = false;
  std::string container_name() const;
};

// -------------------------------------------------------------------
// PythonSandbox
// -------------------------------------------------------------------
class PythonSandbox : public Sandbox {
public:
  explicit PythonSandbox(std::string workdir = "/tmp/neaigon_py");
  Observation execute(const Action &action) override;
  std::string name() const override { return "python"; }
  bool setup_environment() override;
  bool supports_language() const override { return true; }
  bool install_package(const std::string &package_name) override;
  LintResult run_linter(const std::string &source) override;
  Observation run_tests(const std::string &test_filter = "") override;
  FunctionSignature learn_function(const std::string &function_name) override;
  std::string python_path() const { return venv_python_; }

private:
  std::string workdir_;
  std::string venv_python_;
  bool initialized_ = false;
  std::string write_source_file(const std::string &source,
                                const std::string &ext = ".py");
  std::vector<std::string> discover_stdlib_functions(const std::string &module);
  FunctionSignature parse_help_signature(const std::string &help_text,
                                         const std::string &func_name);
};

// -------------------------------------------------------------------
// CompilerSandbox
// -------------------------------------------------------------------
class CompilerSandbox : public Sandbox {
public:
  explicit CompilerSandbox(std::string workdir = "/tmp/neaigon_cc");
  Observation execute(const Action &action) override;
  std::string name() const override { return "compiler"; }
  bool setup_environment() override;
  bool supports_language() const override { return true; }
  LintResult run_linter(const std::string &source) override;
  FunctionSignature learn_function(const std::string &function_name) override;
  Observation compile_with_flags(const std::string &source,
                                 const std::vector<std::string> &flags,
                                 const std::string &output_name = "a.out");

private:
  std::string workdir_;
  std::string compiler_path_;
  std::string write_source_file(const std::string &source,
                                const std::string &filename = "main.cpp");
};

// -------------------------------------------------------------------
// RustSandbox
// -------------------------------------------------------------------
class RustSandbox : public Sandbox {
public:
  explicit RustSandbox(std::string workdir = "/tmp/neaigon_rs");
  Observation execute(const Action &action) override;
  std::string name() const override { return "rust"; }
  bool setup_environment() override;
  bool supports_language() const override { return true; }
  bool install_package(const std::string &package_name) override;
  LintResult run_linter(const std::string &source) override;
  Observation run_tests(const std::string &test_filter = "") override;
  FunctionSignature learn_function(const std::string &function_name) override;

private:
  std::string workdir_;
  bool initialized_ = false;
  std::string write_source_file(const std::string &source,
                                const std::string &filename = "main.rs");
};

// -------------------------------------------------------------------
// NodeSandbox
// -------------------------------------------------------------------
class NodeSandbox : public Sandbox {
public:
  explicit NodeSandbox(std::string workdir = "/tmp/neaigon_js");
  Observation execute(const Action &action) override;
  std::string name() const override { return "node"; }
  bool setup_environment() override;
  bool supports_language() const override { return true; }
  bool install_package(const std::string &package_name) override;
  LintResult run_linter(const std::string &source) override;
  Observation run_tests(const std::string &test_filter = "") override;
  FunctionSignature learn_function(const std::string &function_name) override;
  bool ensure_typescript();

private:
  std::string workdir_;
  bool initialized_ = false;
  std::string write_source_file(const std::string &source,
                                const std::string &filename = "index.js");
};

// -------------------------------------------------------------------
// SandboxManager
// -------------------------------------------------------------------
class SandboxManager {
public:
  explicit SandboxManager(
      std::string rootfs = "/var/sandbox/rootfs",
      std::string lang_workspace_root = "/tmp/neaigon_lang");
  ~SandboxManager();
  Observation execute(const Action &action);
  PythonSandbox *python_sandbox() { return python_.get(); }
  CompilerSandbox *compiler_sandbox() { return compiler_.get(); }
  RustSandbox *rust_sandbox() { return rust_.get(); }
  NodeSandbox *node_sandbox() { return node_.get(); }
  JavaSandbox *java_sandbox() { return java_.get(); }
  Sandbox *sandbox_for_language(const std::string &lang);

private:
  std::unique_ptr<DockerSandbox> docker_;
  std::unique_ptr<ChrootSandbox> chroot_;
  std::unique_ptr<PythonSandbox> python_;
  std::unique_ptr<CompilerSandbox> compiler_;
  std::unique_ptr<RustSandbox> rust_;
  std::unique_ptr<NodeSandbox> node_;
  std::unique_ptr<LocalSandbox> local_;
  std::unique_ptr<JavaSandbox> java_;
  std::string lang_root_;
  Sandbox *system_sandbox_ = nullptr;
};

} // namespace neaigon