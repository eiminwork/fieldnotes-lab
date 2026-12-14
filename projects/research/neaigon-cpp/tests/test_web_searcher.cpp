#include "knowledge/web_searcher.hpp"
#include <gtest/gtest.h>

using namespace neaigon;

TEST(WebSearcherTest, UrlTrustLevelOfficialDocs) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://docs.python.org/3/library/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://en.cppreference.com/w/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://developer.mozilla.org/en-US/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://doc.rust-lang.org/std/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://nodejs.org/api/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://man7.org/linux/man-pages/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://manpages.ubuntu.com/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://docs.oracle.com/javase/"), 10);
  EXPECT_EQ(WebSearcher::url_trust_level("https://docs.rs/"), 10);
}

TEST(WebSearcherTest, UrlTrustLevelPackageRegistry) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://pypi.org/project/flask/"), 9);
  EXPECT_EQ(WebSearcher::url_trust_level("https://www.npmjs.com/package/express"), 9);
  EXPECT_EQ(WebSearcher::url_trust_level("https://crates.io/crates/serde"), 9);
  EXPECT_EQ(WebSearcher::url_trust_level("https://mvnrepository.com/"), 9);
}

TEST(WebSearcherTest, UrlTrustLevelGithub) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://github.com/neai/neaigon"), 8);
}

TEST(WebSearcherTest, UrlTrustLevelStackOverflow) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://stackoverflow.com/questions/"), 6);
  EXPECT_EQ(WebSearcher::url_trust_level("https://stackexchange.com/"), 6);
}

TEST(WebSearcherTest, UrlTrustLevelBlog) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://medium.com/@user/"), 3);
  EXPECT_EQ(WebSearcher::url_trust_level("https://dev.to/"), 3);
  EXPECT_EQ(WebSearcher::url_trust_level("https://example.blog/"), 3);
}

TEST(WebSearcherTest, UrlTrustLevelDefault) {
  EXPECT_EQ(WebSearcher::url_trust_level("https://example.com/"), 5);
}

TEST(WebSearcherTest, CacheBehavior) {
  WebSearcher ws;
  ws.clear_cache();
  // Fetching an invalid URL returns empty, but doesn't crash
  std::string result = ws.fetch("https://nonexistent.invalid/");
  EXPECT_TRUE(result.empty());
  // Second call should return cached result (also empty)
  result = ws.fetch("https://nonexistent.invalid/");
  EXPECT_TRUE(result.empty());
}

TEST(WebSearcherTest, ClearCache) {
  WebSearcher ws;
  ws.clear_cache();
  SUCCEED();
}

TEST(WebSearcherTest, SearchEmptyQuery) {
  WebSearcher ws;
  auto results = ws.search("", 5);
  EXPECT_TRUE(results.empty());
}