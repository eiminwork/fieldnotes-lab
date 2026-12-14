#include "knowledge/causal_graph.hpp"
#include "knowledge/semantic_extractor.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(SemanticExtractorTest, ExtractVerbObject) {
  SemanticExtractor se;
  auto result = se.extract("create a new directory");
  EXPECT_FALSE(result.verb.empty());
  EXPECT_GT(result.confidence, 0.0);
}

TEST(SemanticExtractorTest, ExtractVerbObjectEmpty) {
  SemanticExtractor se;
  auto result = se.extract("");
  EXPECT_TRUE(result.verb.empty());
  EXPECT_TRUE(result.object.empty());
}

TEST(SemanticExtractorTest, KnownVerbs) {
  SemanticExtractor se;
  auto verbs = se.known_verbs();
  EXPECT_FALSE(verbs.empty());
}

TEST(SemanticExtractorTest, KnownObjects) {
  SemanticExtractor se;
  auto objects = se.known_objects();
  EXPECT_FALSE(objects.empty());
}

TEST(SemanticExtractorTest, AddPattern) {
  SemanticExtractor se;
  se.add_pattern("custom (\\w+) pattern", "custom_verb", "custom_object");
  auto result = se.extract("custom test pattern");
  EXPECT_EQ(result.verb, "custom_verb");
}

TEST(SemanticExtractorTest, ExtractFromDocClaim) {
  SemanticExtractor se;
  DocClaim claim;
  claim.subject = "function";
  claim.predicate = "returns a string";
  claim.action = "convert";
  claim.object = "text";
  auto result = se.extract_from_claim(claim);
  EXPECT_FALSE(result.verb.empty());
}

TEST(SemanticExtractorTest, LearnIntoGraph) {
  CausalModel model;
  SemanticExtractor se;
  SemanticExtractor::VerbObject vo;
  vo.verb = "create";
  vo.object = "directory";
  vo.confidence = 0.9;
  std::vector<SemanticExtractor::VerbObject> vos = {vo};
  se.learn_into_graph(model, "mkdir", vos);
  EXPECT_TRUE(model.has_node("mkdir"));
}

TEST(SemanticExtractorTest, BehaviouralClustererClassify) {
  BehaviouralClusterer bc;
  EXPECT_EQ(bc.classify_by_extension("file.txt"), BehaviouralClusterer::BehaviourClass::TEXT_FILE);
  EXPECT_EQ(bc.classify_by_extension("script.py"), BehaviouralClusterer::BehaviourClass::SOURCE_CODE);
  EXPECT_EQ(bc.classify_by_extension("archive.tar.gz"), BehaviouralClusterer::BehaviourClass::COMPRESSED_FILE);
}

TEST(SemanticExtractorTest, BehaviouralClustererProbeToken) {
  BehaviouralClusterer bc;
  auto sig = bc.probe_token("test.py");
  EXPECT_EQ(sig.primary_class, BehaviouralClusterer::BehaviourClass::SOURCE_CODE);
  EXPECT_GT(sig.confidence, 0.0);
}

TEST(SemanticExtractorTest, BehaviouralClustererExtensionAccuracy) {
  BehaviouralClusterer bc;
  double acc = bc.extension_accuracy();
  EXPECT_GE(acc, 0.0);
  EXPECT_LE(acc, 1.0);
}

TEST(SemanticExtractorTest, BehaviourToNodeType) {
  EXPECT_EQ(BehaviouralClusterer::behaviour_to_node_type(BehaviouralClusterer::BehaviourClass::DIRECTORY), NodeType::DIRECTORY);
  EXPECT_EQ(BehaviouralClusterer::behaviour_to_node_type(BehaviouralClusterer::BehaviourClass::REGULAR_FILE), NodeType::FILE);
}

TEST(SemanticExtractorTest, BehaviourClassString) {
  std::string s = BehaviouralClusterer::behaviour_class_string(BehaviouralClusterer::BehaviourClass::DIRECTORY);
  EXPECT_FALSE(s.empty());
}