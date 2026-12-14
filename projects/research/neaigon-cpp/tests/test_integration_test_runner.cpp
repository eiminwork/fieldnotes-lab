#include "learning/integration_test_runner.hpp"
#include <gtest/gtest.h>

namespace neaigon {
namespace {

TEST(IntegrationTestRunnerTest, TestFromSpec) {
  auto test = IntegrationTestRunner::test_from_spec("GET", "/api/health",
                                                    "Health check");
  EXPECT_EQ(test.method, "GET");
  EXPECT_EQ(test.path, "/api/health");
  EXPECT_EQ(test.description, "Health check");
  EXPECT_EQ(test.expected_status, 200);
}

TEST(IntegrationTestRunnerTest, IsCurlAvailable) {
  // curl is typically available on Linux
  bool available = IntegrationTestRunner::is_curl_available();
  // We don't assert true/false since it depends on the system
  // But we verify it doesn't crash
  SUCCEED();
}

TEST(IntegrationTestRunnerTest, RunTestWithoutServer) {
  IntegrationTestRunner runner;
  IntegrationTest test;
  test.method = "GET";
  test.path = "/nonexistent";
  test.timeout_seconds = 2.0;

  auto result = runner.run_test(test, "http://localhost:1");
  // Should fail gracefully (no server on port 1)
  EXPECT_FALSE(result.passed);
  // Either curl wasn't available or the request failed
}

} // namespace
} // namespace neaigon