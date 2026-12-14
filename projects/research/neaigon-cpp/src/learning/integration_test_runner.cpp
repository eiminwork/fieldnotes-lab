#include "integration_test_runner.hpp"
#include <array>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <memory>
#include <spdlog/spdlog.h>
#include <sstream>
#include <sys/wait.h>
#include <unistd.h>

namespace neaigon {

IntegrationTestRunner::IntegrationTestRunner() = default;

bool IntegrationTestRunner::is_curl_available() {
  return (access("/usr/bin/curl", X_OK) == 0 || access("/bin/curl", X_OK) == 0);
}

IntegrationTestResult
IntegrationTestRunner::execute_curl(const std::string &url,
                                    const IntegrationTest &test) {
  IntegrationTestResult result;
  auto start = std::chrono::steady_clock::now();

  // Build curl command
  std::vector<std::string> args = {"-s", "-o", "-", "-w", "%{http_code}"};
  args.push_back("-X");
  args.push_back(test.method);
  args.push_back(url + test.path);

  if (!test.request_body.empty()) {
    args.push_back("-H");
    args.push_back("Content-Type: application/json");
    args.push_back("-d");
    args.push_back(test.request_body);
  }

  args.push_back("--max-time");
  args.push_back(std::to_string(static_cast<int>(test.timeout_seconds)));

  // Execute via fork/exec
  int out_pipe[2];
  if (pipe(out_pipe) < 0) {
    result.error = "pipe() failed";
    return result;
  }

  pid_t pid = fork();
  if (pid < 0) {
    close(out_pipe[0]);
    close(out_pipe[1]);
    result.error = "fork() failed";
    return result;
  }

  if (pid == 0) {
    close(out_pipe[0]);
    dup2(out_pipe[1], STDOUT_FILENO);
    dup2(out_pipe[1], STDERR_FILENO);
    close(out_pipe[1]);

    std::vector<const char *> argv;
    argv.push_back("curl");
    for (const auto &arg : args)
      argv.push_back(arg.c_str());
    argv.push_back(nullptr);

    execvp("curl", const_cast<char *const *>(argv.data()));
    _exit(127);
  }

  close(out_pipe[1]);

  // Read output
  std::string output;
  char buf[4096];
  ssize_t n;
  while ((n = read(out_pipe[0], buf, sizeof(buf) - 1)) > 0) {
    buf[n] = '\0';
    output.append(buf);
  }
  close(out_pipe[0]);

  int status;
  waitpid(pid, &status, 0);

  auto end = std::chrono::steady_clock::now();
  result.duration_seconds = std::chrono::duration<double>(end - start).count();

  // Parse the last 3 chars as HTTP status code
  if (output.size() >= 3) {
    std::string status_str = output.substr(output.size() - 3);
    result.actual_status = std::stoi(status_str);
    result.response_body = output.substr(0, output.size() - 3);
  }

  result.passed =
      (result.actual_status == test.expected_status) &&
      (test.response_assertion.empty() ||
       result.response_body.find(test.response_assertion) != std::string::npos);

  if (!result.passed) {
    result.error = "Expected status " + std::to_string(test.expected_status) +
                   ", got " + std::to_string(result.actual_status);
  }

  spdlog::debug("IntegrationTestRunner: {} {} -> {} ({}s)", test.method,
                test.path, result.actual_status, result.duration_seconds);
  return result;
}

IntegrationTestResult
IntegrationTestRunner::run_test(const IntegrationTest &test,
                                const std::string &base_url) {
  if (!is_curl_available()) {
    IntegrationTestResult result;
    result.error = "curl not available";
    return result;
  }
  return execute_curl(base_url, test);
}

std::vector<IntegrationTestResult>
IntegrationTestRunner::run_suite(const std::vector<IntegrationTest> &tests,
                                 const std::string &base_url) {
  std::vector<IntegrationTestResult> results;
  results.reserve(tests.size());
  for (const auto &test : tests) {
    results.push_back(run_test(test, base_url));
  }
  return results;
}

IntegrationTest
IntegrationTestRunner::test_from_spec(const std::string &method,
                                      const std::string &path,
                                      const std::string &description) {
  IntegrationTest test;
  test.method = method;
  test.path = path;
  test.description = description;
  return test;
}

} // namespace neaigon