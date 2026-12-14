#pragma once

#include "engine/sandbox.hpp"
#include "types.hpp"
#include <functional>
#include <random>
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// RandomInputGenerator — produces random test inputs of various types
// for property-based testing of generated code.
// -------------------------------------------------------------------
class RandomInputGenerator {
public:
  RandomInputGenerator(unsigned seed = std::random_device{}());

  // Generate a random string
  std::string string(size_t min_len = 0, size_t max_len = 50);

  // Generate a random integer
  int integer(int min = -1000, int max = 1000);

  // Generate a random double
  double real(double min = -1000.0, double max = 1000.0);

  // Generate a random boolean
  bool boolean();

  // Generate a vector of random strings
  std::vector<std::string> string_vector(size_t count = 10,
                                         size_t max_str_len = 20);

  // Generate a vector of random integers
  std::vector<int> int_vector(size_t count = 10);

  // Generate a random filename/path
  std::string filename();

  // Reset the generator with a new seed
  void reseed(unsigned seed);

  // Access the underlying random engine (for advanced use)
  std::mt19937 &engine() { return rng_; }

private:
  std::mt19937 rng_;
};

// -------------------------------------------------------------------
// Property — an invariant that must hold for all inputs.
// The check function receives a string containing test code preamble +
// the actual test assertion for a single random input.
// The Property framework generates N random inputs and runs them
// through the sandbox.
// -------------------------------------------------------------------
struct Property {
  std::string name;        // e.g., "length preserved"
  std::string description; // human-readable
  // Given a random input value, produce a test assertion string
  // in the target language that returns 0 if passed, non-zero if failed.
  // The assertion is appended to the function's test harness.
  std::function<std::string(const std::string &random_input,
                            const std::string &language)>
      generate_assertion;
};

// -------------------------------------------------------------------
// PropertyTestResult — the aggregate result of running N properties
// across K random inputs.
// -------------------------------------------------------------------
struct PropertyTestResult {
  bool all_passed = false;
  int total_assertions = 0;
  int passed_assertions = 0;
  int failed_assertions = 0;
  std::vector<std::string> failing_inputs;   // first few failing inputs
  std::vector<std::string> property_results; // "✓ length preserved" or "✗ ..."

  double pass_rate() const {
    return total_assertions > 0
               ? static_cast<double>(passed_assertions) / total_assertions
               : 0.0;
  }
};

// -------------------------------------------------------------------
// PropertyTestSuite — a collection of properties to test against
// a generated function. Can be run inline or via sandbox.
// -------------------------------------------------------------------
class PropertyTestSuite {
public:
  PropertyTestSuite();

  // Add a property to the suite
  void add(const Property &prop);

  // Add a property with inline lambda
  void add(const std::string &name, const std::string &description,
           std::function<std::string(const std::string &, const std::string &)>
               generator);

  // Run all properties with N random inputs each
  // test_harness: a template with {FUNC_NAME} and {ASSERTIONS} placeholders
  PropertyTestResult run(int num_inputs, RandomInputGenerator &gen,
                         const std::string &language,
                         const std::string &func_name, SandboxManager &sandbox);

  // Run properties and check against a known Observation (for post-hoc
  // verification)
  PropertyTestResult run_against_observations(
      int num_inputs, RandomInputGenerator &gen, const std::string &language,
      const std::string &func_name,
      const std::function<std::string(const std::string &)> &get_test_code);

  // Built-in properties for common operations
  static std::vector<Property> default_string_properties();
  static std::vector<Property> default_int_properties();
  static std::vector<Property> default_list_properties();

  // Get all registered properties
  const std::vector<Property> &properties() const { return properties_; }

private:
  std::vector<Property> properties_;

  // Build a language-specific test harness surrounding the assertions
  std::string build_test_harness(const std::string &language,
                                 const std::string &func_name,
                                 const std::string &assertions);
};

} // namespace neaigon