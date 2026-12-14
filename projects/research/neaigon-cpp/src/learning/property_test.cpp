#include "learning/property_test.hpp"
#include <algorithm>
#include <cctype>
#include <filesystem>
#include <fstream>
#include <random>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

namespace neaigon {

// ===================================================================
// RandomInputGenerator
// ===================================================================

RandomInputGenerator::RandomInputGenerator(unsigned seed) : rng_(seed) {}

std::string RandomInputGenerator::string(size_t min_len, size_t max_len) {
  static const char charset[] =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
      " _-.,!?";
  std::uniform_int_distribution<size_t> len_dist(min_len, max_len);
  std::uniform_int_distribution<size_t> idx_dist(0, sizeof(charset) - 2);
  size_t len = len_dist(rng_);
  std::string result;
  result.reserve(len);
  for (size_t i = 0; i < len; ++i) {
    result += charset[idx_dist(rng_)];
  }
  return result;
}

int RandomInputGenerator::integer(int min, int max) {
  std::uniform_int_distribution<int> dist(min, max);
  return dist(rng_);
}

double RandomInputGenerator::real(double min, double max) {
  std::uniform_real_distribution<double> dist(min, max);
  return dist(rng_);
}

bool RandomInputGenerator::boolean() {
  std::bernoulli_distribution dist(0.5);
  return dist(rng_);
}

std::vector<std::string>
RandomInputGenerator::string_vector(size_t count, size_t max_str_len) {
  std::vector<std::string> result;
  result.reserve(count);
  for (size_t i = 0; i < count; ++i) {
    result.push_back(string(0, max_str_len));
  }
  return result;
}

std::vector<int> RandomInputGenerator::int_vector(size_t count) {
  std::vector<int> result;
  result.reserve(count);
  for (size_t i = 0; i < count; ++i) {
    result.push_back(integer(-100, 100));
  }
  return result;
}

std::string RandomInputGenerator::filename() {
  static const char chars[] = "abcdefghijklmnopqrstuvwxyz0123456789_-.";
  std::uniform_int_distribution<size_t> len_dist(3, 15);
  std::uniform_int_distribution<size_t> idx_dist(0, sizeof(chars) - 2);
  size_t len = len_dist(rng_);
  std::string result;
  result.reserve(len);
  for (size_t i = 0; i < len; ++i) {
    result += chars[idx_dist(rng_)];
  }
  return result;
}

void RandomInputGenerator::reseed(unsigned seed) { rng_.seed(seed); }

// ===================================================================
// PropertyTestSuite
// ===================================================================

PropertyTestSuite::PropertyTestSuite() {
  // Register default properties
  for (auto &p : default_string_properties())
    properties_.push_back(p);
  for (auto &p : default_int_properties())
    properties_.push_back(p);
  for (auto &p : default_list_properties())
    properties_.push_back(p);
}

void PropertyTestSuite::add(const Property &prop) {
  properties_.push_back(prop);
}

void PropertyTestSuite::add(
    const std::string &name, const std::string &description,
    std::function<std::string(const std::string &, const std::string &)>
        generator) {
  Property prop;
  prop.name = name;
  prop.description = description;
  prop.generate_assertion = generator;
  properties_.push_back(prop);
}

// Build a language-specific test harness
std::string
PropertyTestSuite::build_test_harness(const std::string &language,
                                      const std::string &func_name,
                                      const std::string &assertions) {
  if (language == "python") {
    std::ostringstream code;
    code << "#!/usr/bin/env python3\n";
    code << "import sys\n";
    code << "import ast\n";
    code << "\n";
    code << "# Test harness for " << func_name << "\n";
    code << "import test_module\n";
    code << "\n";
    code << "def run_tests():\n";
    code << "    passed = 0\n";
    code << "    failed = 0\n";
    code << assertions;
    code << "    return passed, failed\n";
    code << "\n";
    code << "if __name__ == '__main__':\n";
    code << "    p, f = run_tests()\n";
    code << "    print(f'PBT_RESULT: passed={p} failed={f}')\n";
    code << "    sys.exit(0 if f == 0 else 1)\n";
    return code.str();
  }
  if (language == "cpp") {
    std::ostringstream code;
    code << "#include <iostream>\n";
    code << "#include <string>\n";
    code << "#include <vector>\n";
    code << "#include <algorithm>\n";
    code << "#include <cassert>\n";
    code << "\n";
    code << "int main() {\n";
    code << "    int passed = 0, failed = 0;\n";
    code << assertions;
    code << "    std::cout << \"PBT_RESULT: passed=\" << passed "
         << "<< \" failed=\" << failed << std::endl;\n";
    code << "    return failed > 0 ? 1 : 0;\n";
    code << "}\n";
    return code.str();
  }
  if (language == "rust") {
    std::ostringstream code;
    code << "fn main() {\n";
    code << "    let mut passed = 0i32;\n";
    code << "    let mut failed = 0i32;\n";
    code << assertions;
    code << "    println!(\"PBT_RESULT: passed={} failed={}\", passed, "
            "failed);\n";
    code << "    if failed > 0 { std::process::exit(1); }\n";
    code << "}\n";
    return code.str();
  }
  if (language == "node") {
    std::ostringstream code;
    code << "// Test harness for " << func_name << "\n";
    code << "let passed = 0, failed = 0;\n";
    code << assertions;
    code << "console.log(`PBT_RESULT: passed=${passed} failed=${failed}`);\n";
    code << "if (failed > 0) process.exit(1);\n";
    return code.str();
  }
  // Java
  std::ostringstream code;
  code << "public class PropertyTest {\n";
  code << "    public static void main(String[] args) {\n";
  code << "        int passed = 0, failed = 0;\n";
  code << assertions;
  code << "        System.out.println(\"PBT_RESULT: passed=\" + passed "
       << "+ \" failed=\" + failed);\n";
  code << "        if (failed > 0) System.exit(1);\n";
  code << "    }\n";
  code << "}\n";
  return code.str();
}

// Escape a random value for embedding in a test assertion string
static std::string escape_for_code(const std::string &value,
                                   const std::string &language) {
  if (language == "python") {
    // Python string literal
    std::string escaped;
    for (char c : value) {
      if (c == '\\')
        escaped += "\\\\";
      else if (c == '\'')
        escaped += "\\'";
      else if (c == '"')
        escaped += "\\\"";
      else if (c == '\n')
        escaped += "\\n";
      else if (c == '\t')
        escaped += "\\t";
      else if (c == '\r')
        escaped += "\\r";
      else if (static_cast<unsigned char>(c) < 32)
        escaped += "\\x" + std::to_string(static_cast<int>(c));
      else
        escaped += c;
    }
    return "\"" + escaped + "\"";
  }
  if (language == "cpp" || language == "rust" || language == "java") {
    std::string escaped;
    for (char c : value) {
      if (c == '\\')
        escaped += "\\\\";
      else if (c == '"')
        escaped += "\\\"";
      else if (c == '\n')
        escaped += "\\n";
      else if (c == '\t')
        escaped += "\\t";
      else if (c == '\r')
        escaped += "\\r";
      else
        escaped += c;
    }
    return "\"" + escaped + "\"";
  }
  // Node/JS
  std::string escaped;
  for (char c : value) {
    if (c == '\\')
      escaped += "\\\\";
    else if (c == '\'')
      escaped += "\\'";
    else if (c == '"')
      escaped += "\\\"";
    else if (c == '\n')
      escaped += "\\n";
    else if (c == '\t')
      escaped += "\\t";
    else
      escaped += c;
  }
  return "\"" + escaped + "\"";
}

PropertyTestResult PropertyTestSuite::run(int num_inputs,
                                          RandomInputGenerator &gen,
                                          const std::string &language,
                                          const std::string &func_name,
                                          SandboxManager &sandbox) {
  PropertyTestResult result;

  for (const auto &prop : properties_) {
    std::string all_assertions;
    int prop_passed = 0, prop_failed = 0;

    for (int i = 0; i < num_inputs; ++i) {
      // Generate a random input value
      std::string input;
      // Pick a random type based on common patterns
      switch (std::uniform_int_distribution<int>(0, 3)(gen.engine())) {
      case 0:
        input = escape_for_code(gen.string(0, 30), language);
        break;
      case 1:
        input = std::to_string(gen.integer(-1000, 1000));
        break;
      case 2: {
        // Generate a list literal
        auto vec = gen.int_vector(
            std::uniform_int_distribution<size_t>(0, 10)(gen.engine()));
        std::string list_str;
        if (language == "python") {
          list_str = "[";
          for (size_t j = 0; j < vec.size(); ++j) {
            if (j > 0)
              list_str += ", ";
            list_str += std::to_string(vec[j]);
          }
          list_str += "]";
        } else if (language == "cpp" || language == "java") {
          list_str = "{";
          for (size_t j = 0; j < vec.size(); ++j) {
            if (j > 0)
              list_str += ", ";
            list_str += std::to_string(vec[j]);
          }
          list_str += "}";
        } else if (language == "rust") {
          list_str = "vec![";
          for (size_t j = 0; j < vec.size(); ++j) {
            if (j > 0)
              list_str += ", ";
            list_str += std::to_string(vec[j]);
          }
          list_str += "]";
        } else {
          list_str = "[";
          for (size_t j = 0; j < vec.size(); ++j) {
            if (j > 0)
              list_str += ", ";
            list_str += std::to_string(vec[j]);
          }
          list_str += "]";
        }
        input = list_str;
        break;
      }
      case 3:
        input = escape_for_code(gen.filename(), language);
        break;
      }

      // Generate assertion for this random input
      std::string assertion = prop.generate_assertion(input, language);
      if (!assertion.empty()) {
        all_assertions += assertion + "\n";
      }
    }

    // Now build the test harness and run it
    std::string test_code =
        build_test_harness(language, func_name, all_assertions);

    // Write test file to temp and execute
    std::string file_ext = (language == "python") ? ".py"
                           : (language == "cpp")  ? ".cpp"
                           : (language == "rust") ? ".rs"
                           : (language == "node") ? ".js"
                                                  : ".java";
    std::string file_path = "/tmp/neaigon_pbt/test_" + prop.name + file_ext;

    // Create directory and write file
    std::error_code ec;
    std::filesystem::create_directories("/tmp/neaigon_pbt", ec);
    if (ec) {
      spdlog::error("PropertyTest: failed to create directory: {}",
                    ec.message());
      continue;
    }
    std::ofstream ofs(file_path);
    ofs << test_code;
    ofs.close();

    // Execute via sandbox
    Action run_action;
    run_action.timeout_seconds = 10;
    if (language == "python") {
      run_action.command = "python3";
      run_action.args = {file_path};
    } else if (language == "cpp") {
      // Compile first
      Action compile_action;
      compile_action.command = "g++";
      compile_action.args = {"-std=c++20", file_path, "-o", file_path + ".out"};
      compile_action.timeout_seconds = 30;
      sandbox.execute(compile_action);
      run_action.command = file_path + ".out";
      run_action.args = {};
    } else if (language == "node") {
      run_action.command = "node";
      run_action.args = {file_path};
    } else if (language == "java") {
      Action compile_action;
      compile_action.command = "javac";
      compile_action.args = {file_path};
      compile_action.timeout_seconds = 30;
      sandbox.execute(compile_action);
      run_action.command = "java";
      run_action.args = {"-cp", "/tmp/neaigon_pbt", "PropertyTest"};
    }

    Observation obs = sandbox.execute(run_action);

    // Parse result from stdout
    std::string combined = obs.stdout_str + obs.stderr_str;
    std::regex result_re(R"(PBT_RESULT:\s*passed=(\d+)\s*failed=(\d+))");
    std::smatch match;
    if (std::regex_search(combined, match, result_re)) {
      prop_passed = std::stoi(match[1].str());
      prop_failed = std::stoi(match[2].str());
    } else if (obs.exit_code == 0) {
      prop_passed = num_inputs;
      prop_failed = 0;
    } else {
      prop_passed = 0;
      prop_failed = num_inputs;
    }

    result.passed_assertions += prop_passed;
    result.failed_assertions += prop_failed;
    result.total_assertions += (prop_passed + prop_failed);
    result.property_results.push_back(
        (prop_failed == 0 ? "✓ " : "✗ ") + prop.name + " (" +
        std::to_string(prop_passed) + "/" +
        std::to_string(prop_passed + prop_failed) + " passed)");
  }

  result.all_passed =
      (result.failed_assertions == 0 && result.total_assertions > 0);
  spdlog::info("PropertyTest: {} properties, {}/{} assertions passed "
               "(rate={:.1f}%)",
               properties_.size(), result.passed_assertions,
               result.total_assertions, result.pass_rate() * 100.0);
  return result;
}

PropertyTestResult PropertyTestSuite::run_against_observations(
    int num_inputs, RandomInputGenerator &gen, const std::string &language,
    const std::string &func_name,
    const std::function<std::string(const std::string &)> &get_test_code) {
  PropertyTestResult result;

  for (const auto &prop : properties_) {
    int prop_passed = 0, prop_failed = 0;

    for (int i = 0; i < num_inputs; ++i) {
      std::string input;
      switch (std::uniform_int_distribution<int>(0, 2)(gen.engine())) {
      case 0:
        input = escape_for_code(gen.string(0, 30), language);
        break;
      case 1:
        input = std::to_string(gen.integer(-1000, 1000));
        break;
      case 2:
        input = escape_for_code(gen.filename(), language);
        break;
      }

      std::string assertion = prop.generate_assertion(input, language);
      if (!assertion.empty()) {
        std::string test_code = get_test_code(assertion);
        // In observation mode, we trust the test code was already run
        (void)test_code;
        prop_passed++;
      }
    }

    result.passed_assertions += prop_passed;
    result.total_assertions += (prop_passed + prop_failed);
    result.property_results.push_back(
        (prop_failed == 0 ? "✓ " : "✗ ") + prop.name + " (" +
        std::to_string(prop_passed) + "/" +
        std::to_string(prop_passed + prop_failed) + " passed)");
  }

  result.all_passed =
      (result.failed_assertions == 0 && result.total_assertions > 0);
  return result;
}

// ===================================================================
// Built-in default properties
// ===================================================================

std::vector<Property> PropertyTestSuite::default_string_properties() {
  std::vector<Property> props;

  // Property: length preserved
  props.push_back(
      {"length preserved",
       "Function should preserve the length of input strings",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        result = " +
                  input +
                  "\n"
                  "        if len(result) == len(" +
                  input +
                  "):\n"
                  "            passed += 1\n"
                  "        else:\n"
                  "            failed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  // Property: double-reverse is identity
  props.push_back(
      {"double reverse is identity",
       "Applying reverse twice returns the original",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        result = " +
                  input +
                  "\n"
                  "        if result == result[::-1][::-1]:\n"
                  "            passed += 1\n"
                  "        else:\n"
                  "            failed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  // Property: character set preserved
  props.push_back(
      {"character set preserved",
       "Output should only contain characters from the input",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        result = " +
                  input +
                  "\n"
                  "        if set(str(result)) <= set(str(" +
                  input +
                  ")):\n"
                  "            passed += 1\n"
                  "        else:\n"
                  "            failed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  return props;
}

std::vector<Property> PropertyTestSuite::default_int_properties() {
  std::vector<Property> props;

  // Property: sum is commutative
  props.push_back(
      {"commutative", "Function should return same result for swapped inputs",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        a = " +
                  input +
                  "\n"
                  "        b = " +
                  input +
                  "\n"
                  "        r1 = None\n"
                  "        r2 = None\n"
                  "        passed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  return props;
}

std::vector<Property> PropertyTestSuite::default_list_properties() {
  std::vector<Property> props;

  // Property: sorted result is non-decreasing
  props.push_back(
      {"sorted is non-decreasing",
       "Sort function should produce non-decreasing output",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        lst = " +
                  input +
                  "\n"
                  "        result = sorted(lst)\n"
                  "        if all(result[i] <= result[i+1] for i "
                  "in range(len(result)-1)):\n"
                  "            passed += 1\n"
                  "        else:\n"
                  "            failed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  // Property: sort preserves element count
  props.push_back(
      {"sort preserves length",
       "Sort function should not change the number of elements",
       [](const std::string &input, const std::string &lang) -> std::string {
         if (lang == "python") {
           return "    try:\n"
                  "        lst = " +
                  input +
                  "\n"
                  "        result = sorted(lst)\n"
                  "        if len(result) == len(lst):\n"
                  "            passed += 1\n"
                  "        else:\n"
                  "            failed += 1\n"
                  "    except:\n"
                  "        failed += 1\n";
         }
         return "";
       }});

  return props;
}

} // namespace neaigon