#pragma once

#include <string>

namespace neaigon {

struct CliColor {
  static std::string success(const std::string &s) { return "\x1b[32m" + s + "\x1b[0m"; }
  static std::string failure(const std::string &s) { return "\x1b[31m" + s + "\x1b[0m"; }
  static std::string warning(const std::string &s) { return "\x1b[33m" + s + "\x1b[0m"; }
  static std::string info(const std::string &s) { return "\x1b[36m" + s + "\x1b[0m"; }

  static const char *green() { return "\x1b[32m"; }
  static const char *red() { return "\x1b[31m"; }
  static const char *yellow() { return "\x1b[33m"; }
  static const char *cyan() { return "\x1b[36m"; }
  static const char *reset() { return "\x1b[0m"; }
};

class ProgressBar {
public:
  explicit ProgressBar(const std::string &label, int width = 30);
  void set_progress(double ratio);
  void finish(bool ok);

private:
  std::string label_;
  int width_;
};

} // namespace neaigon
