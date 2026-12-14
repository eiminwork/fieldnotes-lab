#include "knowledge/causal_graph.hpp"
#include "learning/framework_learner.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(FrameworkLearnerTest, DetectRoleWebFramework) {
  EXPECT_EQ(FrameworkLearner::detect_role("Flask", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Django", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("FastAPI", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Express", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Spring", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Actix-Web", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Rocket", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Rails", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Laravel", {}), FrameworkRole::WEB_FRAMEWORK);
  EXPECT_EQ(FrameworkLearner::detect_role("Gin", {}), FrameworkRole::WEB_FRAMEWORK);
}

TEST(FrameworkLearnerTest, DetectRoleORM) {
  EXPECT_EQ(FrameworkLearner::detect_role("SQLAlchemy", {}), FrameworkRole::ORM);
  EXPECT_EQ(FrameworkLearner::detect_role("Prisma", {}), FrameworkRole::ORM);
  EXPECT_EQ(FrameworkLearner::detect_role("Hibernate", {}), FrameworkRole::ORM);
  EXPECT_EQ(FrameworkLearner::detect_role("Diesel", {}), FrameworkRole::ORM);
  EXPECT_EQ(FrameworkLearner::detect_role("GORM", {}), FrameworkRole::ORM);
}

TEST(FrameworkLearnerTest, DetectRoleTesting) {
  EXPECT_EQ(FrameworkLearner::detect_role("pytest", {}), FrameworkRole::TESTING);
  EXPECT_EQ(FrameworkLearner::detect_role("Jest", {}), FrameworkRole::TESTING);
  EXPECT_EQ(FrameworkLearner::detect_role("JUnit", {}), FrameworkRole::TESTING);
}

TEST(FrameworkLearnerTest, DetectRoleFromApiClaims) {
  std::vector<std::string> claims = {"@app.route('/')", "HTTP request handler"};
  EXPECT_EQ(FrameworkLearner::detect_role("unknown", claims), FrameworkRole::WEB_FRAMEWORK);
}

TEST(FrameworkLearnerTest, StoreConcept) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  FrameworkConcept fw;
  fw.name = "Flask";
  fw.language = "python";
  fw.role = FrameworkRole::WEB_FRAMEWORK;
  fw.dependencies = {"werkzeug", "click"};
  fw.key_classes = {"Flask", "Blueprint"};
  fw.key_functions = {"route", "run"};

  fl.store_concept(fw);

  EXPECT_TRUE(model.has_node("framework:python:Flask"));
  EXPECT_TRUE(model.has_node("role:web_framework"));
  EXPECT_TRUE(model.has_node("dependency:werkzeug"));
  EXPECT_TRUE(model.has_node("class:Flask:Flask"));
}

TEST(FrameworkLearnerTest, IsKnown) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  EXPECT_FALSE(fl.is_known("flask"));
  fl.learn_framework("flask");
  EXPECT_TRUE(fl.is_known("flask"));
}

TEST(FrameworkLearnerTest, BootstrapCommonFrameworks) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  fl.bootstrap_common_frameworks();
  EXPECT_TRUE(fl.is_known("flask"));
  EXPECT_TRUE(fl.is_known("fastapi"));
  EXPECT_TRUE(fl.is_known("sqlalchemy"));
  EXPECT_TRUE(fl.is_known("express"));
  EXPECT_TRUE(fl.is_known("spring"));
}

TEST(FrameworkLearnerTest, GenerateScaffoldFlask) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  auto fw = fl.learn_framework("flask");
  auto scaffold = fl.generate_scaffold(fw, "test_app");

  EXPECT_FALSE(scaffold.empty());
  EXPECT_NE(scaffold.find("Flask(__name__)"), std::string::npos);
  EXPECT_NE(scaffold.find("@app.route('/')"), std::string::npos);
  EXPECT_NE(scaffold.find("@app.route('/health')"), std::string::npos);
  EXPECT_NE(scaffold.find("app.run(host='0.0.0.0', port=8000, debug=True)"), std::string::npos);
}

TEST(FrameworkLearnerTest, GenerateScaffoldExpress) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  auto fw = fl.learn_framework("express");
  auto scaffold = fl.generate_scaffold(fw, "test_app");

  EXPECT_FALSE(scaffold.empty());
  EXPECT_NE(scaffold.find("express"), std::string::npos);
  EXPECT_NE(scaffold.find("app.get('/'"), std::string::npos);
  EXPECT_NE(scaffold.find("app.listen"), std::string::npos);
}

TEST(FrameworkLearnerTest, GenerateScaffoldFastAPI) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  auto fw = fl.learn_framework("fastapi");
  auto scaffold = fl.generate_scaffold(fw, "test_api");

  EXPECT_FALSE(scaffold.empty());
  EXPECT_NE(scaffold.find("FastAPI()"), std::string::npos);
  EXPECT_NE(scaffold.find("@app.route('/')"), std::string::npos);
}

TEST(FrameworkLearnerTest, GenerateScaffoldSQLAlchemy) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  auto fw = fl.learn_framework("sqlalchemy");
  auto scaffold = fl.generate_scaffold(fw, "test_db");

  EXPECT_FALSE(scaffold.empty());
  EXPECT_NE(scaffold.find("create_engine"), std::string::npos);
  EXPECT_NE(scaffold.find("declarative_base"), std::string::npos);
  EXPECT_NE(scaffold.find("class User"), std::string::npos);
}

TEST(FrameworkLearnerTest, VerifyScaffoldNoSandbox) {
  CausalModel model;
  WebSearcher searcher;
  FrameworkLearner fl(model, &searcher, nullptr, nullptr);

  auto fw = fl.learn_framework("flask");
  bool result = fl.verify_scaffold(fw, "test_app");

  EXPECT_FALSE(result);
  EXPECT_TRUE(model.has_node("framework:python:flask:scaffold_verified"));
  auto *edge = model.get_edge("framework:python:flask",
                              "framework:python:flask:scaffold_verified");
  ASSERT_NE(edge, nullptr);
  EXPECT_EQ(edge->status, EdgeStatus::REFUTED);
  EXPECT_EQ(edge->provenance, ProvenanceType::SANDBOX);
}