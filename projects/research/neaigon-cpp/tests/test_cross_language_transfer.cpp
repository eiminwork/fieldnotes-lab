#include "engine/local_sandbox.hpp"
#include "engine/sandbox.hpp"
#include "knowledge/causal_graph.hpp"
#include "knowledge/pattern_memory.hpp"
#include "learning/cross_language_transfer.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

class CrossLanguageTransferTest : public ::testing::Test {
protected:
  void SetUp() override {
    model_ = std::make_unique<CausalModel>();
    memory_ = std::make_unique<PatternMemory>(":memory:");
    sandbox_ = std::make_unique<SandboxManager>("/var/sandbox/rootfs");
    clt_ = std::make_unique<CrossLanguageTransfer>(*model_, *memory_, *sandbox_);
  }

  std::unique_ptr<CausalModel> model_;
  std::unique_ptr<PatternMemory> memory_;
  std::unique_ptr<SandboxManager> sandbox_;
  std::unique_ptr<CrossLanguageTransfer> clt_;
};

TEST_F(CrossLanguageTransferTest, InitialState) {
  auto stats = clt_->stats();
  EXPECT_EQ(stats.total_concepts, 17);
  EXPECT_EQ(stats.verified_equivalents, 0);
  EXPECT_EQ(stats.cross_edges_created, 0);
}

TEST_F(CrossLanguageTransferTest, DefaultMappings) {
  auto &mappings = clt_->mappings();
  EXPECT_EQ(mappings.size(), 17);
}

TEST_F(CrossLanguageTransferTest, DefaultMappingNames) {
  auto &mappings = clt_->mappings();
  std::vector<std::string> names;
  for (const auto &m : mappings)
    names.push_back(m.concept_name);
  EXPECT_NE(std::find(names.begin(), names.end(), "sort"), names.end());
  EXPECT_NE(std::find(names.begin(), names.end(), "reverse"), names.end());
  EXPECT_NE(std::find(names.begin(), names.end(), "length"), names.end());
  EXPECT_NE(std::find(names.begin(), names.end(), "map"), names.end());
  EXPECT_NE(std::find(names.begin(), names.end(), "filter"), names.end());
  EXPECT_NE(std::find(names.begin(), names.end(), "join"), names.end());
}

TEST_F(CrossLanguageTransferTest, RegisterMapping) {
  CrossLanguageMapping mapping;
  mapping.concept_name = "test_concept";
  mapping.description = "A test concept";
  CrossLanguageMapping::LangFunc lf;
  lf.language = "python";
  lf.name = "test_func";
  lf.params = "(x)";
  lf.return_type = "int";
  lf.test_call = "test_func(1)";
  lf.expected_output = "1";
  mapping.equivalents.push_back(lf);

  clt_->register_mapping(mapping);
  EXPECT_EQ(clt_->mappings().size(), 18);
}

TEST_F(CrossLanguageTransferTest, StoreInGraph) {
  clt_->store_in_graph("sort", {"python", "cpp"});
  EXPECT_TRUE(model_->has_node("cross_language:sort"));
}

TEST_F(CrossLanguageTransferTest, GenerateTestForPython) {
  CrossLanguageMapping::LangFunc lf;
  lf.language = "python";
  lf.name = "sorted";
  lf.params = "(iterable)";
  lf.return_type = "list";
  lf.test_call = "sorted([3,1,2])";
  lf.expected_output = "[1,2,3]";

  std::string test = clt_->generate_test(lf);
  EXPECT_FALSE(test.empty());
  EXPECT_NE(test.find("sorted([3,1,2])"), std::string::npos);
}

TEST_F(CrossLanguageTransferTest, GenerateTestForCpp) {
  CrossLanguageMapping::LangFunc lf;
  lf.language = "cpp";
  lf.name = "std::sort";
  lf.params = "(first, last)";
  lf.return_type = "void";
  lf.test_call = "std::sort(v.begin(), v.end())";
  lf.expected_output = "";

  std::string test = clt_->generate_test(lf);
  EXPECT_FALSE(test.empty());
}

TEST_F(CrossLanguageTransferTest, GenerateTestForNode) {
  CrossLanguageMapping::LangFunc lf;
  lf.language = "node";
  lf.name = "Array.prototype.sort";
  lf.params = "()";
  lf.return_type = "Array";
  lf.test_call = "[3,1,2].sort()";
  lf.expected_output = "[1,2,3]";

  std::string test = clt_->generate_test(lf);
  EXPECT_FALSE(test.empty());
}

TEST_F(CrossLanguageTransferTest, GenerateTestForJava) {
  CrossLanguageMapping::LangFunc lf;
  lf.language = "java";
  lf.name = "Collections.sort";
  lf.params = "(List)";
  lf.return_type = "void";
  lf.test_call = "Collections.sort(list)";
  lf.expected_output = "";

  std::string test = clt_->generate_test(lf);
  EXPECT_FALSE(test.empty());
  EXPECT_NE(test.find("class Test"), std::string::npos);
}

TEST_F(CrossLanguageTransferTest, GenerateTestForRust) {
  CrossLanguageMapping::LangFunc lf;
  lf.language = "rust";
  lf.name = "vec::sort";
  lf.params = "()";
  lf.return_type = "void";
  lf.test_call = "v.sort()";
  lf.expected_output = "";

  std::string test = clt_->generate_test(lf);
  EXPECT_FALSE(test.empty());
}

TEST_F(CrossLanguageTransferTest, ScanAndTransfer) {
  clt_->init_default_mappings();
  int result = clt_->scan_and_transfer();
  EXPECT_EQ(result, 0);
}