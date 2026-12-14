#pragma once

#include "engine/sandbox.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// JavaSandbox: compile and run Java code with persistent workspace.
// Uses javac for compilation and java for execution.
// Supports autonomous function learning via JDK stdlib introspection.
// -------------------------------------------------------------------
class JavaSandbox : public Sandbox {
public:
  explicit JavaSandbox(std::string workdir = "/tmp/neaigon_java");
  Observation execute(const Action &action) override;
  std::string name() const override { return "java"; }
  bool setup_environment() override;
  bool supports_language() const override { return true; }
  LintResult run_linter(const std::string &source) override;
  FunctionSignature learn_function(const std::string &function_name) override;

  // Compile a Java source file and return the observation
  Observation compile(const std::string &source,
                      const std::string &class_name = "Main");

  // Run a compiled Java class and return the observation
  Observation run_class(const std::string &class_name = "Main",
                        const std::vector<std::string> &args = {});

  // Check if javac/java are available
  static bool is_java_available();

  // Discover Java stdlib functions via javap introspection
  std::vector<std::string> discover_stdlib_functions();

private:
  std::string workdir_;
  bool initialized_ = false;
  std::string java_home_; // detected JAVA_HOME or /usr/lib/jvm

  std::string write_source_file(const std::string &source,
                                const std::string &filename = "Main.java");

  // Find JAVA_HOME by checking common paths
  static std::string detect_java_home();

  // Parse javap output to extract method signatures
  FunctionSignature parse_javap_signature(const std::string &javap_output,
                                          const std::string &class_name,
                                          const std::string &method_name);
};

} // namespace neaigon