#pragma once

#include "types.hpp"
#include <string>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// IntegrationTest — defines a single test for an API/service
// -------------------------------------------------------------------
struct IntegrationTest {
  std::string method; // GET, POST, PUT, DELETE
  std::string path;   // e.g. "/api/shorten"
  std::string request_body;
  int expected_status = 200;
  std::string response_assertion; // substring to check in response
  std::string description;
  double timeout_seconds = 10.0;
};

// -------------------------------------------------------------------
// IntegrationTestResult — outcome of running an IntegrationTest
// -------------------------------------------------------------------
struct IntegrationTestResult {
  bool passed = false;
  int actual_status = 0;
  std::string response_body;
  std::string error;
  double duration_seconds = 0.0;
};

// -------------------------------------------------------------------
// IntegrationTestRunner — executes curl-based tests against running
// services. Results can be stored as causal episodes.
// -------------------------------------------------------------------
class IntegrationTestRunner {
public:
  IntegrationTestRunner();

  // Run a single integration test
  IntegrationTestResult
  run_test(const IntegrationTest &test,
           const std::string &base_url = "http://localhost:8080");

  // Run a suite of tests
  std::vector<IntegrationTestResult>
  run_suite(const std::vector<IntegrationTest> &tests,
            const std::string &base_url = "http://localhost:8080");

  // Generate an IntegrationTest from a CodeSpec (testing the generated code)
  static IntegrationTest test_from_spec(const std::string &method,
                                        const std::string &path,
                                        const std::string &description);

  // Check if curl is available
  static bool is_curl_available();

private:
  // Execute curl and parse response
  IntegrationTestResult execute_curl(const std::string &url,
                                     const IntegrationTest &test);
};

} // namespace neaigon