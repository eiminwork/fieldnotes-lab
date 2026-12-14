#include "logger.hpp"

namespace neaigon {

static bool initialized = false;

void Logger::init() {
  if (initialized)
    return;
  initialized = true;
  auto console = spdlog::stdout_color_mt("neaigon");
  console->set_level(spdlog::level::info);
  console->set_pattern("[%Y-%m-%d %H:%M:%S.%e] [%n] [%^%l%$] %v");
  spdlog::set_default_logger(console);
  spdlog::info("neaigon v0.1.0 starting");
}

std::shared_ptr<spdlog::logger> Logger::get(const std::string &name) {
  auto logger = spdlog::get(name);
  if (logger)
    return logger;
  return spdlog::default_logger();
}

} // namespace neaigon