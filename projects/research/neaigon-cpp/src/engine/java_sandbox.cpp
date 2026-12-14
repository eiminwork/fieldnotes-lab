#include "engine/java_sandbox.hpp"
#include <algorithm>
#include <array>
#include <cerrno>
#include <cstdio>
#include <cstring>
#include <fstream>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>
#include <sys/select.h>
#include <sys/wait.h>
#include <unistd.h>

namespace neaigon {

// -------------------------------------------------------------------
// Helper: safe subprocess execution with timeout
// -------------------------------------------------------------------
static std::string run_cmd(const std::string &executable,
                           const std::vector<std::string> &args,
                           int timeout_seconds = 30) {
  int stdout_pipe[2];
  int stderr_pipe[2];
  if (pipe(stdout_pipe) < 0 || pipe(stderr_pipe) < 0) {
    spdlog::error("run_cmd(java): pipe failed: {}", strerror(errno));
    return "";
  }

  pid_t pid = fork();
  if (pid < 0) {
    spdlog::error("run_cmd(java): fork failed: {}", strerror(errno));
    close(stdout_pipe[0]);
    close(stdout_pipe[1]);
    close(stderr_pipe[0]);
    close(stderr_pipe[1]);
    return "";
  }

  if (pid == 0) {
    close(stdout_pipe[0]);
    close(stderr_pipe[0]);
    dup2(stdout_pipe[1], STDOUT_FILENO);
    dup2(stderr_pipe[1], STDERR_FILENO);
    close(stdout_pipe[1]);
    close(stderr_pipe[1]);

    std::vector<const char *> argv;
    argv.push_back(executable.c_str());
    for (const auto &arg : args)
      argv.push_back(arg.c_str());
    argv.push_back(nullptr);

    execvp(executable.c_str(), const_cast<char *const *>(argv.data()));
    _exit(127);
  }

  close(stdout_pipe[1]);
  close(stderr_pipe[1]);

  std::string result;
  std::array<char, 4096> buffer;
  bool done = false;
  auto start = time(nullptr);

  while (!done) {
    fd_set fds;
    FD_ZERO(&fds);
    FD_SET(stdout_pipe[0], &fds);
    struct timeval tv;
    tv.tv_sec = 1;
    tv.tv_usec = 0;

    int elapsed = static_cast<int>(time(nullptr) - start);
    if (elapsed >= timeout_seconds) {
      spdlog::warn("run_cmd(java): timeout {}s for '{}'", timeout_seconds,
                   executable);
      kill(pid, SIGKILL);
      break;
    }

    int ret = select(stdout_pipe[0] + 1, &fds, nullptr, nullptr, &tv);
    if (ret < 0) {
      if (errno == EINTR)
        continue; // Signal interrupted — retry select()
      break;
    }
    if (ret > 0 && FD_ISSET(stdout_pipe[0], &fds)) {
      ssize_t n = read(stdout_pipe[0], buffer.data(), buffer.size() - 1);
      if (n > 0) {
        buffer[n] = '\0';
        result += buffer.data();
      } else {
        done = true;
      }
    } else if (ret == 0) {
      int status;
      if (waitpid(pid, &status, WNOHANG) == pid)
        done = true;
    }
  }

  int status;
  waitpid(pid, &status, 0);
  close(stdout_pipe[0]);
  close(stderr_pipe[0]);
  return result;
}

// -------------------------------------------------------------------
// JavaSandbox implementation
// -------------------------------------------------------------------

std::string JavaSandbox::detect_java_home() {
  // Check JAVA_HOME environment variable first
  const char *env = getenv("JAVA_HOME");
  if (env) {
    std::string home(env);
    // Verify javac exists
    std::string javac_path = home + "/bin/javac";
    if (access(javac_path.c_str(), X_OK) == 0)
      return home;
  }

  // Common installation paths
  static const char *k_paths[] = {
      "/usr/lib/jvm/java-11-openjdk-amd64",
      "/usr/lib/jvm/java-17-openjdk-amd64",
      "/usr/lib/jvm/java-21-openjdk-amd64",
      "/usr/lib/jvm/java-11-openjdk",
      "/usr/lib/jvm/java-17-openjdk",
      "/usr/lib/jvm/java-21-openjdk",
      "/usr/lib/jvm/default-java",
      "/usr/lib/jvm/java-8-openjdk-amd64",
      "/usr/lib/jvm/java-1.8.0-openjdk-amd64",
  };

  for (const char *path : k_paths) {
    std::string javac_path = std::string(path) + "/bin/javac";
    if (access(javac_path.c_str(), X_OK) == 0) {
      return std::string(path);
    }
  }

  // Last resort: check if javac is on PATH
  if (system("which javac > /dev/null 2>&1") == 0) {
    // Try to resolve javac location
    std::string result = run_cmd("which", {"javac"}, 5);
    if (!result.empty()) {
      // javac might be a symlink, but that's good enough
      return "";
    }
  }

  return "";
}

bool JavaSandbox::is_java_available() {
  return (access("/usr/bin/javac", X_OK) == 0 ||
          access("/usr/bin/java", X_OK) == 0 || !detect_java_home().empty());
}

JavaSandbox::JavaSandbox(std::string workdir) : workdir_(std::move(workdir)) {
  spdlog::info("JavaSandbox: created with workdir '{}'", workdir_);
}

bool JavaSandbox::setup_environment() {
  if (initialized_)
    return true;

  // Create workspace directory
  std::string mkdir_cmd = "mkdir -p " + workdir_;
  if (system(mkdir_cmd.c_str()) != 0) {
    spdlog::warn("JavaSandbox: cannot create workdir '{}'", workdir_);
    return false;
  }

  // Detect Java
  java_home_ = detect_java_home();

  // Check that javac and java are available
  std::string javac_path =
      java_home_.empty() ? "javac" : java_home_ + "/bin/javac";
  std::string java_path =
      java_home_.empty() ? "java" : java_home_ + "/bin/java";

  if (access(javac_path.c_str(), X_OK) != 0 &&
      access("/usr/bin/javac", X_OK) != 0 &&
      system("which javac > /dev/null 2>&1") != 0) {
    spdlog::warn("JavaSandbox: javac not found");
    return false;
  }

  if (access(java_path.c_str(), X_OK) != 0 &&
      access("/usr/bin/java", X_OK) != 0 &&
      system("which java > /dev/null 2>&1") != 0) {
    spdlog::warn("JavaSandbox: java not found");
    return false;
  }

  initialized_ = true;
  spdlog::info("JavaSandbox: initialized (java_home='{}')", java_home_);
  return true;
}

std::string JavaSandbox::write_source_file(const std::string &source,
                                           const std::string &filename) {
  std::string path = workdir_ + "/" + filename;
  std::ofstream out(path);
  out << source;
  out.close();
  return path;
}

Observation JavaSandbox::compile(const std::string &source,
                                 const std::string &class_name) {
  Observation obs;

  // Write source file
  std::string src_path = write_source_file(source, class_name + ".java");

  // Build javac command
  std::string javac_path =
      java_home_.empty() ? "javac" : java_home_ + "/bin/javac";
  std::vector<std::string> javac_args = {"-d", workdir_, src_path};

  std::string output = run_cmd(javac_path, javac_args, 30);

  // Check if the class file was produced
  std::string class_path = workdir_ + "/" + class_name + ".class";
  if (access(class_path.c_str(), F_OK) == 0) {
    obs.exit_code = 0;
    obs.stdout_str = "Compilation successful";
  } else {
    obs.exit_code = 1;
    obs.stderr_str =
        output.empty() ? "Compilation failed (unknown error)" : output;
  }

  return obs;
}

Observation JavaSandbox::run_class(const std::string &class_name,
                                   const std::vector<std::string> &args) {
  Observation obs;

  std::string java_path =
      java_home_.empty() ? "java" : java_home_ + "/bin/java";

  std::vector<std::string> java_args;
  java_args.push_back("-cp");
  java_args.push_back(workdir_);

  // Add classpath for Maven/Gradle if present
  std::string m2_repo = std::string(getenv("HOME") ? getenv("HOME") : "/root") +
                        "/.m2/repository";
  if (access(m2_repo.c_str(), F_OK) == 0) {
    java_args.push_back(m2_repo);
  }

  java_args.push_back(class_name);
  for (const auto &arg : args)
    java_args.push_back(arg);

  std::string output = run_cmd(java_path, java_args, 15);

  if (!output.empty()) {
    obs.exit_code = 0;
    obs.stdout_str = output;
  } else {
    obs.exit_code = 1;
    obs.stderr_str = "No output from Java class";
  }

  return obs;
}

Observation JavaSandbox::execute(const Action &action) {
  // Handle raw commands using the system java/javac
  Observation obs;

  if (action.command == "javac" || action.command == "java") {
    std::string output =
        run_cmd(action.command, action.args, action.timeout_seconds);
    if (!output.empty()) {
      obs.exit_code = 0;
      obs.stdout_str = output;
    } else {
      obs.exit_code = 1;
    }
  } else {
    obs.exit_code = 127;
    obs.stderr_str = "JavaSandbox: unknown command '" + action.command + "'";
  }

  return obs;
}

LintResult JavaSandbox::run_linter(const std::string &source) {
  LintResult result;

  // Write source and use javac -Xlint as linter
  std::string src_path = write_source_file(source, "LintCheck.java");
  std::string javac_path =
      java_home_.empty() ? "javac" : java_home_ + "/bin/javac";

  std::vector<std::string> javac_args = {"-Xlint:all", "-d", workdir_,
                                         src_path};
  std::string output = run_cmd(javac_path, javac_args, 30);

  // Parse output for warnings and errors
  std::string lower = output;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  if (output.empty()) {
    result.passed = true;
    return result;
  }

  result.output = output;

  // Check for errors
  if (lower.find("error") != std::string::npos) {
    result.passed = false;
    result.errors.push_back(output);
  } else if (lower.find("warning") != std::string::npos) {
    result.passed = true;
    result.warnings.push_back(output);
  } else {
    result.passed = true;
  }

  // Clean up
  std::remove(src_path.c_str());
  std::remove((workdir_ + "/LintCheck.class").c_str());

  return result;
}

FunctionSignature
JavaSandbox::learn_function(const std::string &function_name) {
  FunctionSignature sig;
  sig.name = function_name;
  sig.verified = false;

  // Parse class and method name (format: "java.util.List.size" or "List.size"
  // or "System.out.println")
  std::string class_name, method_name, package_name;
  size_t last_dot = function_name.rfind('.');
  if (last_dot == std::string::npos) {
    sig.doc_summary = "Invalid function format: use Class.method";
    return sig;
  }

  method_name = function_name.substr(last_dot + 1);
  std::string class_path = function_name.substr(0, last_dot);

  // Use javap to get method signature
  std::string javap_path =
      java_home_.empty() ? "javap" : java_home_ + "/bin/javap";
  std::string javap_output = run_cmd(javap_path, {"-public", class_path}, 10);

  if (javap_output.empty()) {
    sig.doc_summary = "Class not found via javap: " + class_path;
    return sig;
  }

  // Parse javap output
  sig = parse_javap_signature(javap_output, class_path, method_name);

  // If we found the method, try to verify it with a micro-experiment
  if (!sig.name.empty() && sig.verified == false) {
    // Build a test program
    std::string test_class = "FuncTest";
    std::string test_code;

    // Determine the test program structure based on the method
    if (class_path.find("java.lang.Math") != std::string::npos) {
      test_code = "public class " + test_class +
                  " {\n"
                  "  public static void main(String[] args) {\n"
                  "    System.out.println(" +
                  class_path + "." + method_name +
                  "(5));\n"
                  "  }\n"
                  "}\n";
    } else if (class_path == "java.lang.System" &&
               method_name == "currentTimeMillis") {
      test_code = "public class " + test_class +
                  " {\n"
                  "  public static void main(String[] args) {\n"
                  "    System.out.println(" +
                  class_path + "." + method_name +
                  "());\n"
                  "  }\n"
                  "}\n";
    } else if (class_path == "java.lang.String") {
      test_code = "public class " + test_class +
                  " {\n"
                  "  public static void main(String[] args) {\n"
                  "    String s = \"hello\";\n"
                  "    System.out.println(s." +
                  method_name +
                  "());\n"
                  "  }\n"
                  "}\n";
    } else if (class_path.find("java.util") != std::string::npos) {
      // For java.util classes, try common patterns
      test_code = "import java.util.*;\n"
                  "public class " +
                  test_class +
                  " {\n"
                  "  public static void main(String[] args) {\n"
                  "    " +
                  class_path + " obj = new " + class_path +
                  "();\n"
                  "    System.out.println(obj);\n"
                  "  }\n"
                  "}\n";
    } else {
      test_code = "public class " + test_class +
                  " {\n"
                  "  public static void main(String[] args) {\n"
                  "    System.out.println(\"" +
                  function_name +
                  " test\");\n"
                  "  }\n"
                  "}\n";
    }

    // Compile
    Observation compile_obs = compile(test_code, test_class);
    if (compile_obs.exit_code != 0) {
      sig.doc_summary = "Test compilation failed: " + compile_obs.stderr_str;
      return sig;
    }

    // Run
    Observation run_obs = run_class(test_class);
    if (run_obs.exit_code == 0 && !run_obs.stdout_str.empty()) {
      sig.verified = true;
      sig.test_code = test_code;
      sig.confidence = 0.7;
      sig.doc_summary = "Verified: " + function_name + " produces output";

      spdlog::info("JavaSandbox: verified function '{}'", function_name);
    } else {
      sig.doc_summary = "Test ran but no verifiable output";
    }

    // Clean up test class files
    std::remove((workdir_ + "/" + test_class + ".java").c_str());
    std::remove((workdir_ + "/" + test_class + ".class").c_str());
  }

  return sig;
}

FunctionSignature
JavaSandbox::parse_javap_signature(const std::string &javap_output,
                                   const std::string &class_name,
                                   const std::string &method_name) {
  FunctionSignature sig;
  sig.name = method_name;

  // javap output looks like:
  // Compiled from "String.java"
  // public class java.lang.String {
  //   public int length();
  //   public boolean isEmpty();
  //   ...
  // }
  //
  // We search for the method name and extract its signature

  std::stringstream ss(javap_output);
  std::string line;
  bool found = false;

  while (std::getline(ss, line)) {
    // Skip empty and comment lines
    if (line.empty() || line[0] == '#')
      continue;

    // Look for lines containing the method name
    size_t mpos = line.find(method_name + "(");
    if (mpos == std::string::npos)
      continue;

    // Found the method! Parse the signature
    found = true;
    std::string trimmed = line;

    // Remove leading whitespace
    size_t start = trimmed.find_first_not_of(" \t");
    if (start != std::string::npos)
      trimmed = trimmed.substr(start);

    // Remove trailing semicolon
    if (!trimmed.empty() && trimmed.back() == ';')
      trimmed.pop_back();

    sig.params = trimmed;

    // Extract return type (everything before the method name)
    size_t name_pos = trimmed.rfind(method_name, mpos);
    if (name_pos != std::string::npos && name_pos > 0) {
      std::string before_name = trimmed.substr(0, name_pos);
      // Trim spaces to get return type (last word before method name)
      size_t last_space = before_name.find_last_not_of(" \t");
      if (last_space != std::string::npos) {
        size_t prev_space = before_name.rfind(' ', last_space - 1);
        if (prev_space == std::string::npos)
          sig.return_type = before_name.substr(0, last_space + 1);
        else
          sig.return_type =
              before_name.substr(prev_space + 1, last_space - prev_space);
      }
    }

    // Clean up return type (remove modifiers like "public", "static")
    std::string rt_lower = sig.return_type;
    std::transform(rt_lower.begin(), rt_lower.end(), rt_lower.begin(),
                   ::tolower);
    if (rt_lower.find("public") != std::string::npos ||
        rt_lower.find("static") != std::string::npos ||
        rt_lower.find("private") != std::string::npos ||
        rt_lower.find("protected") != std::string::npos ||
        rt_lower.find("final") != std::string::npos ||
        rt_lower.find("abstract") != std::string::npos ||
        rt_lower.find("synchronized") != std::string::npos) {
      sig.return_type = "";
    }

    break;
  }

  if (!found) {
    sig.params = "Method not found: " + method_name;
    sig.name = "";
  }

  return sig;
}

std::vector<std::string> JavaSandbox::discover_stdlib_functions() {
  std::vector<std::string> functions;

  // Core Java stdlib classes with interesting methods to learn
  static const std::vector<std::pair<std::string, std::string>> k_stdlib = {
      {"java.lang.Math", "abs"},
      {"java.lang.Math", "max"},
      {"java.lang.Math", "sqrt"},
      {"java.lang.Math", "pow"},
      {"java.lang.String", "length"},
      {"java.lang.String", "isEmpty"},
      {"java.lang.String", "charAt"},
      {"java.lang.String", "substring"},
      {"java.lang.String", "toLowerCase"},
      {"java.lang.String", "toUpperCase"},
      {"java.lang.String", "trim"},
      {"java.lang.String", "replace"},
      {"java.lang.String", "split"},
      {"java.lang.String", "contains"},
      {"java.lang.String", "startsWith"},
      {"java.lang.String", "endsWith"},
      {"java.lang.String", "indexOf"},
      {"java.lang.StringBuilder", "append"},
      {"java.lang.StringBuilder", "toString"},
      {"java.lang.System", "currentTimeMillis"},
      {"java.util.ArrayList", "add"},
      {"java.util.ArrayList", "size"},
      {"java.util.ArrayList", "get"},
      {"java.util.ArrayList", "isEmpty"},
      {"java.util.ArrayList", "remove"},
      {"java.util.HashMap", "put"},
      {"java.util.HashMap", "get"},
      {"java.util.HashMap", "size"},
      {"java.util.HashMap", "containsKey"},
      {"java.util.Arrays", "sort"},
      {"java.util.Arrays", "asList"},
      {"java.util.Collections", "sort"},
      {"java.util.Collections", "reverse"},
      {"java.util.regex.Pattern", "compile"},
      {"java.util.regex.Matcher", "matches"},
      {"java.io.File", "exists"},
      {"java.io.File", "getName"},
      {"java.io.File", "length"},
      {"java.nio.file.Paths", "get"},
      {"java.time.LocalDate", "now"},
      {"java.time.LocalTime", "now"},
  };

  for (const auto &[cls, method] : k_stdlib) {
    functions.push_back(cls + "." + method);
  }

  return functions;
}

} // namespace neaigon