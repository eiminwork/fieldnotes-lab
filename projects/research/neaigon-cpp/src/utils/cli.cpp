#include "cli.hpp"
#include <cstdio>

namespace neaigon {

ProgressBar::ProgressBar(const std::string &label, int width)
    : label_(label), width_(width) {
  printf("%s", label_.c_str());
  printf(" [");
  for (int i = 0; i < width_; ++i)
    printf(" ");
  printf("] 0%%");
  fflush(stdout);
}

void ProgressBar::set_progress(double ratio) {
  if (ratio < 0.0)
    ratio = 0.0;
  if (ratio > 1.0)
    ratio = 1.0;
  int filled = static_cast<int>(ratio * width_);
  printf("\r%s [", label_.c_str());
  for (int i = 0; i < width_; ++i) {
    if (i < filled)
      printf("%s█%s", CliColor::green(), CliColor::reset());
    else
      printf(" ");
  }
  printf("] %d%%", static_cast<int>(ratio * 100));
  fflush(stdout);
}

void ProgressBar::finish(bool ok) {
  set_progress(ok ? 1.0 : 0.0);
  printf(" %s\n", ok ? CliColor::success("✓").c_str() : CliColor::failure("✗").c_str());
  fflush(stdout);
}

} // namespace neaigon
