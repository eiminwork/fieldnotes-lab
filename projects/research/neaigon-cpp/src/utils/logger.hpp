#pragma once

#include <memory>
#include <spdlog/sinks/stdout_color_sinks.h>
#include <spdlog/spdlog.h>
#include <string>

namespace neaigon {

class Logger {
public:
  static void init();
  static std::shared_ptr<spdlog::logger> get(const std::string &name);
};

} // namespace neaigon