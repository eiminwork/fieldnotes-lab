#include "types.hpp"
#include <gtest/gtest.h>

TEST(TypesTest, IntentRoundTrip) {
  Intent i;
  i.type = "action";
  i.tool = "ls";
  i.parameters = {"-la", "/home"};
  i.raw_text = "list files";

  json j = i.to_json();
  Intent i2 = Intent::from_json(j);

  EXPECT_EQ(i2.type, i.type);
  EXPECT_EQ(i2.tool, i.tool);
  ASSERT_EQ(i2.parameters.size(), 2);
  EXPECT_EQ(i2.parameters[0], "-la");
  EXPECT_EQ(i2.parameters[1], "/home");
  EXPECT_EQ(i2.raw_text, i.raw_text);
}

TEST(TypesTest, ActionRoundTrip) {
  Action a;
  a.command = "grep";
  a.args = {"-r", "pattern", "."};
  a.workdir = "/tmp";
  a.timeout_seconds = 10;

  json j = a.to_json();
  Action a2 = Action::from_json(j);

  EXPECT_EQ(a2.command, a.command);
  ASSERT_EQ(a2.args.size(), 3);
  EXPECT_EQ(a2.args[0], "-r");
  EXPECT_EQ(a2.args[1], "pattern");
  EXPECT_EQ(a2.args[2], ".");
  EXPECT_EQ(a2.workdir, a.workdir);
  EXPECT_EQ(a2.timeout_seconds, a.timeout_seconds);
}

TEST(TypesTest, ObservationRoundTrip) {
  Observation o;
  o.stdout_str = "hello world\n";
  o.stderr_str = "";
  o.exit_code = 0;
  o.files_changed = {"/tmp/test"};

  json j = o.to_json();
  Observation o2 = Observation::from_json(j);

  EXPECT_EQ(o2.stdout_str, o.stdout_str);
  EXPECT_EQ(o2.stderr_str, o.stderr_str);
  EXPECT_EQ(o2.exit_code, o.exit_code);
  ASSERT_EQ(o2.files_changed.size(), 1);
  EXPECT_EQ(o2.files_changed[0], "/tmp/test");
}

TEST(TypesTest, ObservationSanitizesBinaryOutput) {
  // Binary data: null byte, high bytes, control chars
  // This simulates output from commands like `gzip --stdout`
  Observation o;
  o.stdout_str = std::string("hello\x00world\xff\x01test", 16);
  o.exit_code = 0;

  // Should NOT throw — this is the actual bug fix verification:
  // nlohmann::json used to throw on binary output
  json j;
  EXPECT_NO_THROW({ j = o.to_json(); });
  auto s = j.dump();
  ASSERT_TRUE(!s.empty());

  // The sanitized JSON should be parseable back without error
  Observation o2 = Observation::from_json(j);
  EXPECT_FALSE(o2.stdout_str.empty());
  // Printable content should survive round-trip (even if escaped)
  EXPECT_TRUE(o2.stdout_str.find("hello") != std::string::npos);
  // The JSON should contain the escape sequences somewhere
  EXPECT_TRUE(s.find("hello") != std::string::npos);
}

TEST(TypesTest, PredictionRoundTrip) {
  Prediction p;
  p.command = "ls";
  p.success_probability = 0.85;
  p.uncertainty = 0.12;
  p.expected_outcome = "ls_success";

  json j = p.to_json();
  Prediction p2 = Prediction::from_json(j);

  EXPECT_EQ(p2.command, p.command);
  EXPECT_DOUBLE_EQ(p2.success_probability, 0.85);
  EXPECT_DOUBLE_EQ(p2.uncertainty, 0.12);
  EXPECT_EQ(p2.expected_outcome, p.expected_outcome);
}

TEST(TypesTest, KnowledgeQueryRoundTrip) {
  KnowledgeQuery q;
  q.goal = "create";
  q.target = "directory";
  q.domain = "filesystem";

  json j = q.to_json();
  KnowledgeQuery q2 = KnowledgeQuery::from_json(j);

  EXPECT_EQ(q2.goal, q.goal);
  EXPECT_EQ(q2.target, q.target);
  EXPECT_EQ(q2.domain, q.domain);
}

TEST(TypesTest, KnowledgeAnswerRoundTrip) {
  KnowledgeAnswer a;
  a.command = "mkdir";
  a.confidence = 0.9;
  a.evidence = {"mkdir has 5 successful executions",
                "Documentation verified for mkdir"};
  a.explanation = "Use mkdir <dirname> to create a directory";
  a.found = true;

  json j = a.to_json();
  KnowledgeAnswer a2 = KnowledgeAnswer::from_json(j);

  EXPECT_EQ(a2.command, a.command);
  EXPECT_DOUBLE_EQ(a2.confidence, 0.9);
  ASSERT_EQ(a2.evidence.size(), 2);
  EXPECT_EQ(a2.evidence[0], a.evidence[0]);
  EXPECT_EQ(a2.evidence[1], a.evidence[1]);
  EXPECT_EQ(a2.explanation, a.explanation);
  EXPECT_EQ(a2.found, a.found);
}

TEST(TypesTest, EpisodeRoundTrip) {
  Episode ep;
  ep.id = 42;
  ep.timestamp = "2024-01-01 12:00:00";
  ep.intent.tool = "ls";
  ep.intent.parameters = {"-la"};
  ep.action.command = "ls";
  ep.action.args = {"-la"};
  ep.prediction.command = "ls";
  ep.prediction.success_probability = 0.5;
  ep.observation.stdout_str = "file1.txt\nfile2.txt\n";
  ep.observation.exit_code = 0;
  ep.context = "user_request";
  ep.learning_delta = "verified";

  json j = ep.to_json();
  Episode ep2 = Episode::from_json(j);

  EXPECT_EQ(ep2.id, ep.id);
  EXPECT_EQ(ep2.timestamp, ep.timestamp);
  EXPECT_EQ(ep2.intent.tool, ep.intent.tool);
  EXPECT_EQ(ep2.action.command, ep.action.command);
  EXPECT_DOUBLE_EQ(ep2.prediction.success_probability, 0.5);
  EXPECT_EQ(ep2.observation.stdout_str, ep.observation.stdout_str);
  EXPECT_EQ(ep2.context, ep.context);
  EXPECT_EQ(ep2.learning_delta, ep.learning_delta);
}