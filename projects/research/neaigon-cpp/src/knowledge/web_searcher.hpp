#pragma once

#include <string>
#include <unordered_map>
#include <vector>

namespace neaigon {

/// Represents a single web search result.
struct WebResult {
  std::string title;
  std::string url;
  std::string snippet; // short description from search engine
  int trust_level = 0; // 0-10, higher = more authoritative
};

/// WebSearcher — searches the web for API documentation and fetches page
/// content.
///
/// DuckDuckGo is used as the primary search backend (HTML scraping, no API key
/// needed). Content is fetched via HTTP, HTML → plain-text conversion is done
/// inline. Results are cached in-memory (URL → fetched content) to avoid
/// re-fetching.
class WebSearcher {
public:
  WebSearcher() = default;

  /// Search DuckDuckGo for `query`, return up to `max_results` results.
  /// Results are ranked by trust level (official docs > Stack Overflow >
  /// blogs).
  std::vector<WebResult> search(const std::string &query, int max_results = 8);

  /// Fetch the raw text content of a URL.
  /// Returns empty string on failure. Automatically caches results.
  std::string fetch(const std::string &url);

  /// Clear the fetch cache.
  void clear_cache();

  /// Compute a trust level (0-10) for a given URL domain.
  static int url_trust_level(const std::string &url);

private:
  // in-memory cache: url → fetched plain text
  std::unordered_map<std::string, std::string> cache_;

  // Fetch raw HTTP response body from a URL (follows redirects up to 3 levels).
  std::string http_get(const std::string &url, int max_redirects = 3);

  // Convert raw HTML body to plain text.
  std::string html_to_text(const std::string &html);
};

} // namespace neaigon