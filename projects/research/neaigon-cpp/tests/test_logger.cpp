#include "utils/logger.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(LoggerTest, InitDoesNotCrash) { EXPECT_NO_THROW(Logger::init()); }

TEST(LoggerTest, GetDefaultLogger) {
  Logger::init();
  auto logger = Logger::get("neaigon");
  ASSERT_NE(logger, nullptr);

  // Logger should be valid and accept messages
  EXPECT_NO_THROW(logger->info("test message"));
}

TEST(LoggerTest, GetCustomLogger) {
  Logger::init();
  auto logger = Logger::get("custom_test_logger");
  ASSERT_NE(logger, nullptr);
  EXPECT_NO_THROW(logger->warn("custom logger test"));
}

TEST(LoggerTest, MultipleInitIsSafe) {
  Logger::init();
  Logger::init(); // Should not crash
  Logger::init(); // Or cause issues
  auto logger = Logger::get("neaigon");
  ASSERT_NE(logger, nullptr);
}