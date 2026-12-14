#include "local_sandbox.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <csignal>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <spdlog/spdlog.h>
#include <sys/select.h>
#include <sys/wait.h>
#include <unistd.h>

namespace neaigon {

// Forward-declare the exec_capture helper used in sandbox.cpp
static Observation local_exec_capture(const std::string &cmd,
                                      const std::vector<std::string> &args,
                                      int timeout_sec) {
  std::vector<const char *> argv;
  argv.push_back(cmd.c_str());
  for (const auto &a : args)
    argv.push_back(a.c_str());
  argv.push_back(nullptr);

  int out_pipe[2];
  if (pipe(out_pipe) < 0) {
    Observation obs;
    obs.stderr_str = "pipe failed";
    obs.exit_code = -1;
    return obs;
  }

  pid_t pid = fork();
  if (pid < 0) {
    close(out_pipe[0]);
    close(out_pipe[1]);
    Observation obs;
    obs.stderr_str = "fork failed";
    obs.exit_code = -1;
    return obs;
  }

  if (pid == 0) {
    close(out_pipe[0]);
    dup2(out_pipe[1], STDOUT_FILENO);
    dup2(out_pipe[1], STDERR_FILENO);
    close(out_pipe[1]);
    execvp(cmd.c_str(), const_cast<char *const *>(argv.data()));
    _exit(127);
  }

  close(out_pipe[1]);

  Observation obs;
  auto start = std::chrono::steady_clock::now();
  int timeout_ms = timeout_sec * 1000;
  std::string data;
  bool done = false;

  while (!done) {
    auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(
                       std::chrono::steady_clock::now() - start)
                       .count();
    if (elapsed >= timeout_ms) {
      kill(pid, SIGKILL);
      obs.stderr_str = "Timed out";
      obs.exit_code = -1;
      close(out_pipe[0]);
      waitpid(pid, nullptr, 0);
      return obs;
    }
    fd_set read_fds;
    FD_ZERO(&read_fds);
    FD_SET(out_pipe[0], &read_fds);
    struct timeval tv;
    tv.tv_sec = 0;
    tv.tv_usec = 100000;
    int ret = select(out_pipe[0] + 1, &read_fds, nullptr, nullptr, &tv);
    if (ret < 0)
      break;
    char buf[4096];
    ssize_t n = read(out_pipe[0], buf, sizeof(buf));
    if (n <= 0)
      done = true;
    else
      data.append(buf, n);
  }

  close(out_pipe[0]);
  int status;
  waitpid(pid, &status, 0);
  obs.stdout_str = data;
  if (WIFEXITED(status))
    obs.exit_code = WEXITSTATUS(status);
  else if (WIFSIGNALED(status))
    obs.exit_code = -WTERMSIG(status);
  else
    obs.exit_code = -1;
  return obs;
}

LocalSandbox::LocalSandbox(std::string workdir) : workdir_(std::move(workdir)) {
  std::filesystem::create_directories(workdir_);
}

Observation LocalSandbox::execute(const Action &action) {
  return local_exec_capture(action.command, action.args,
                            action.timeout_seconds);
}

} // namespace neaigon