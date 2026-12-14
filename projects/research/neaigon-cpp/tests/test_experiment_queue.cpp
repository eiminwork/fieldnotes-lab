#include "knowledge/experiment_queue.hpp"
#include "types.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(ExperimentQueueTest, InitiallyEmpty) {
  ExperimentQueue q;
  EXPECT_FALSE(q.has_pending());
  EXPECT_EQ(q.pending_count(), 0);
  EXPECT_EQ(q.total_count(), 0);
  EXPECT_EQ(q.next_experiment(), nullptr);
}

TEST(ExperimentQueueTest, EnqueueAndRetrieveByPriority) {
  ExperimentQueue q;

  Experiment low;
  low.id = "low_priority";
  low.priority = 1;
  q.enqueue(std::move(low));

  Experiment high;
  high.id = "high_priority";
  high.priority = 10;
  q.enqueue(std::move(high));

  // Should return highest priority first
  Experiment *exp = q.next_experiment();
  ASSERT_NE(exp, nullptr);
  EXPECT_EQ(exp->id, "high_priority");
  EXPECT_FALSE(exp->completed);
}

TEST(ExperimentQueueTest, DeduplicatesById) {
  ExperimentQueue q;

  Experiment exp1;
  exp1.id = "test --flag";
  exp1.priority = 5;
  q.enqueue(std::move(exp1));

  Experiment exp2;
  exp2.id = "test --flag"; // Same ID
  exp2.priority = 10;
  q.enqueue(std::move(exp2)); // Should not be added

  EXPECT_EQ(q.total_count(), 1);
  EXPECT_EQ(q.pending_count(), 1);
}

TEST(ExperimentQueueTest, MarkCompletedSkipsCompleted) {
  ExperimentQueue q;

  Experiment exp;
  exp.id = "cmd --opt";
  exp.priority = 5;
  q.enqueue(std::move(exp));

  EXPECT_TRUE(q.has_pending());
  q.mark_completed("cmd --opt", true);
  EXPECT_FALSE(q.has_pending());
  EXPECT_EQ(q.pending_count(), 0);
}

TEST(ExperimentQueueTest, NextReturnsNullWhenAllCompleted) {
  ExperimentQueue q;

  Experiment exp;
  exp.id = "only_one";
  exp.priority = 1;
  q.enqueue(std::move(exp));

  q.mark_completed("only_one", true);
  EXPECT_EQ(q.next_experiment(), nullptr);
}

TEST(ExperimentQueueTest, ClearResetsState) {
  ExperimentQueue q;

  Experiment exp;
  exp.id = "test_clear";
  q.enqueue(std::move(exp));

  EXPECT_TRUE(q.has_pending());
  q.clear();
  EXPECT_FALSE(q.has_pending());
  EXPECT_EQ(q.total_count(), 0);
  EXPECT_EQ(q.pending_count(), 0);
}