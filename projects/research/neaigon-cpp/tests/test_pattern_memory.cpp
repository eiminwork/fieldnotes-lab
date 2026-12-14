#include "knowledge/pattern_memory.hpp"
#include "types.hpp"
#include <cstdio>
#include <gtest/gtest.h>

using namespace neaigon;

// Use a temp database path to avoid clobbering the real one
static const std::string TEST_DB = "/tmp/neaigon_test_pattern.db";

class PatternMemoryTest : public ::testing::Test {
protected:
  void SetUp() override {
    // Remove any leftover test db
    std::remove(TEST_DB.c_str());
  }
  void TearDown() override { std::remove(TEST_DB.c_str()); }
};

TEST_F(PatternMemoryTest, CreateAndStore) {
  PatternMemory mem(TEST_DB);
  EXPECT_EQ(mem.count(), 0);

  Intent intent;
  intent.tool = "ls";
  intent.parameters = {"-la"};

  Action action;
  action.command = "ls";
  action.args = {"-la"};

  Observation obs;
  obs.stdout_str =
      "total 42\n-rw-r--r-- 1 user user 10 Jan 01 12:00 file.txt\n";
  obs.exit_code = 0;

  Episode episode;
  episode.intent = intent;
  episode.action = action;
  episode.observation = obs;
  episode.context = "test";

  int64_t id = mem.store(episode);
  EXPECT_GT(id, 0);
  EXPECT_EQ(mem.count(), 1);
}

TEST_F(PatternMemoryTest, RetrieveById) {
  PatternMemory mem(TEST_DB);

  Intent intent;
  intent.tool = "echo";
  intent.parameters = {"hello"};

  Action action;
  action.command = "echo";
  action.args = {"hello"};

  Observation obs;
  obs.stdout_str = "hello\n";
  obs.exit_code = 0;

  Episode episode;
  episode.intent = intent;
  episode.action = action;
  episode.observation = obs;
  episode.context = "test";

  int64_t id = mem.store(episode);
  auto retrieved = mem.retrieve(id);
  EXPECT_EQ(retrieved.intent.tool, "echo");
  EXPECT_EQ(retrieved.observation.stdout_str, "hello\n");
}

TEST_F(PatternMemoryTest, RecentReturnsMostRecentFirst) {
  PatternMemory mem(TEST_DB);

  for (int i = 0; i < 5; i++) {
    Intent intent;
    intent.tool = "cmd" + std::to_string(i);
    Action action;
    action.command = "cmd" + std::to_string(i);
    Observation obs;
    obs.exit_code = 0;
    Episode ep;
    ep.intent = intent;
    ep.action = action;
    ep.observation = obs;
    ep.context = "test";
    mem.store(ep);
  }

  auto recent = mem.recent(3);
  EXPECT_EQ(recent.size(), 3);
  // Most recent should be "cmd4"
  EXPECT_EQ(recent[0].intent.tool, "cmd4");
}

TEST_F(PatternMemoryTest, SimilaritySearch) {
  PatternMemory mem(TEST_DB);

  // Store episodes with different commands
  std::vector<std::string> commands = {"ls", "ls", "cat", "pwd", "python"};
  for (const auto &cmd : commands) {
    Intent intent;
    intent.tool = cmd;
    intent.raw_text = "run " + cmd;
    Action action;
    action.command = cmd;
    Observation obs;
    obs.stdout_str = cmd + " output here";
    obs.exit_code = 0;
    Episode ep;
    ep.intent = intent;
    ep.action = action;
    ep.observation = obs;
    ep.context = "similarity-test";
    mem.store(ep);
  }

  // Search for episodes similar to "ls"
  Intent query;
  query.tool = "ls";
  auto results = mem.similarity_search(query, 3);

  // Should find at least the ls episodes
  EXPECT_GE(results.size(), 1);
  // The top result should be about "ls"
  EXPECT_EQ(results[0].first.intent.tool, "ls");
  // Similarity should be > 0
  EXPECT_GT(results[0].second, 0.0);
}

TEST_F(PatternMemoryTest, SimilaritySearchWithParameters) {
  PatternMemory mem(TEST_DB);

  // Store a specific episode
  Intent intent;
  intent.tool = "ls";
  intent.parameters = {"-la", "/home"};
  intent.raw_text = "list all files in home";
  Action action;
  action.command = "ls";
  action.args = {"-la", "/home"};
  Observation obs;
  obs.stdout_str = "drwxr-xr-x 2 user user 4096 Jan 01 12:00 .\n";
  obs.exit_code = 0;
  Episode ep;
  ep.intent = intent;
  ep.action = action;
  ep.observation = obs;
  ep.context = "test";
  mem.store(ep);

  // Store a different episode
  Intent intent2;
  intent2.tool = "cat";
  Action action2;
  action2.command = "cat";
  Observation obs2;
  obs2.stdout_str = "file contents";
  obs2.exit_code = 0;
  Episode ep2;
  ep2.intent = intent2;
  ep2.action = action2;
  ep2.observation = obs2;
  ep2.context = "test";
  mem.store(ep2);

  // Search for "list files" — should prefer the ls episode
  Intent query;
  query.tool = "ls";
  query.raw_text = "list files";
  auto results = mem.similarity_search(query, 5);

  ASSERT_GE(results.size(), 1);
  EXPECT_EQ(results[0].first.intent.tool, "ls");
}

TEST_F(PatternMemoryTest, EmptyDatabaseSearch) {
  PatternMemory mem(TEST_DB);
  Intent query;
  query.tool = "nonexistent";
  auto results = mem.similarity_search(query, 5);
  EXPECT_TRUE(results.empty());
}

TEST_F(PatternMemoryTest, CloseAndReopen) {
  {
    PatternMemory mem(TEST_DB);
    Intent intent;
    intent.tool = "persist_test";
    Action action;
    action.command = "persist_test";
    Observation obs;
    obs.exit_code = 0;
    Episode ep;
    ep.intent = intent;
    ep.action = action;
    ep.observation = obs;
    mem.store(ep);
    EXPECT_EQ(mem.count(), 1);
  } // mem closes here

  // Reopen and verify episode persists
  PatternMemory mem2(TEST_DB);
  EXPECT_EQ(mem2.count(), 1);
  auto recent = mem2.recent(1);
  ASSERT_EQ(recent.size(), 1);
  EXPECT_EQ(recent[0].intent.tool, "persist_test");
}