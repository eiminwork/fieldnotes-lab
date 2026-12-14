#include "knowledge/causal_graph.hpp"
#include "knowledge/experiment_queue.hpp"
#include "learning/counterfactual.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(CounterfactualTest, InitialState) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto stats = ce.stats();
  EXPECT_EQ(stats.total_hypotheses, 0);
  EXPECT_EQ(stats.queued_experiments, 0);
  EXPECT_EQ(stats.verified_hypotheses, 0);
}

TEST(CounterfactualTest, GenerateInverseWithNoEdges) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto experiments = ce.generate_inverse_experiments();
  EXPECT_TRUE(experiments.empty());
}

TEST(CounterfactualTest, GenerateAnalogyWithNoEdges) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto experiments = ce.generate_analogy_experiments();
  EXPECT_TRUE(experiments.empty());
}

TEST(CounterfactualTest, GenerateParameterWithNoEdges) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto experiments = ce.generate_parameter_experiments();
  EXPECT_TRUE(experiments.empty());
}

TEST(CounterfactualTest, GenerateCompositionWithNoEdges) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto experiments = ce.generate_composition_experiments();
  EXPECT_TRUE(experiments.empty());
}

TEST(CounterfactualTest, GenerateAll) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  auto experiments = ce.generate_all();
  EXPECT_TRUE(experiments.empty());
}

TEST(CounterfactualTest, InformationGainNoExperiment) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  Experiment exp;
  exp.id = "test_exp";
  exp.description = "test experiment";
  double gain = ce.information_gain(exp);
  EXPECT_GE(gain, 0.0);
}

TEST(CounterfactualTest, QueueBestExperiments) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  EXPECT_NO_THROW(ce.queue_best_experiments(5));
}

TEST(CounterfactualTest, GenerateInverseWithVerifiedEdge) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  model.add_node("mkdir", NodeType::COMMAND, "make directories");
  model.add_node("mkdir_success", NodeType::ABSTRACT, "directory created");
  model.add_edge("mkdir", "mkdir_success", "creates");
  auto *e = model.get_edge("mkdir", "mkdir_success");
  if (e) {
    e->observe(true, ProvenanceType::SANDBOX);
    e->observe(true, ProvenanceType::SANDBOX);
    e->observe(true, ProvenanceType::SANDBOX);
  }

  auto experiments = ce.generate_inverse_experiments();
  EXPECT_NO_THROW(ce.generate_inverse_experiments());
}

TEST(CounterfactualTest, GenerateAnalogyWithCommand) {
  CausalModel model;
  ExperimentQueue eq;
  CounterfactualEngine ce(model, eq);

  model.add_node("ls", NodeType::COMMAND, "list");
  model.add_node("ls_-l", NodeType::COMMAND, "long listing");
  model.add_edge("ls", "ls_-l", "option");
  auto *e = model.get_edge("ls", "ls_-l");
  if (e) {
    e->observe(true, ProvenanceType::SANDBOX);
  }

  EXPECT_NO_THROW(ce.generate_analogy_experiments());
}