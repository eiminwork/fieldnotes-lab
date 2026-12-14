#include "knowledge/web_searcher.hpp"
#include "types.hpp"
#include <algorithm>
#include <cctype>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <regex>
#include <spdlog/spdlog.h>
#include <sstream>

#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#pragma comment(lib, "ws2_32.lib")
#else
#include <arpa/inet.h>
#include <netdb.h>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>
#endif

namespace neaigon {

// ===================================================================
// Trust ranking - domain to trust level (0-10)
// ===================================================================
int WebSearcher::url_trust_level(const std::string &url) {
  std::string lower = url;
  std::transform(lower.begin(), lower.end(), lower.begin(), ::tolower);

  // Official language/docs sites
  if (lower.find("docs.python.org") != std::string::npos ||
      lower.find("docs.oracle.com") != std::string::npos ||
      lower.find("en.cppreference.com") != std::string::npos ||
      lower.find("doc.rust-lang.org") != std::string::npos ||
      lower.find("docs.rs") != std::string::npos ||
      lower.find("nodejs.org/api") != std::string::npos ||
      lower.find("developer.mozilla.org") != std::string::npos ||
      lower.find("man7.org") != std::string::npos ||
      lower.find("manpages.ubuntu.com") != std::string::npos)
    return 10;

  // Package registries
  if (lower.find("pypi.org/project") != std::string::npos ||
      lower.find("npmjs.com/package") != std::string::npos ||
      lower.find("crates.io/crates") != std::string::npos ||
      lower.find("mvnrepository.com") != std::string::npos)
    return 9;

  if (lower.find("github.com") != std::string::npos)
    return 8;

  if (lower.find("stackoverflow.com") != std::string::npos ||
      lower.find("stackexchange.com") != std::string::npos)
    return 6;

  if (lower.find("medium.com") != std::string::npos ||
      lower.find("dev.to") != std::string::npos ||
      lower.find(".blog") != std::string::npos)
    return 3;

  return 5;
}

// ===================================================================
// HTTP GET
// ===================================================================
std::string WebSearcher::http_get(const std::string &url, int max_redirects) {
  if (max_redirects <= 0)
    return "";

  std::string host;
  std::string path;
  int port = 80;
  bool use_ssl = false;

  std::string remaining = url;
  if (remaining.find("https://") == 0) {
    use_ssl = true;
    port = 443;
    remaining = remaining.substr(8);
  } else if (remaining.find("http://") == 0) {
    remaining = remaining.substr(7);
  }

  auto slash = remaining.find('/');
  if (slash != std::string::npos) {
    host = remaining.substr(0, slash);
    path = remaining.substr(slash);
  } else {
    host = remaining;
    path = "/";
  }

  auto colon = host.find(':');
  if (colon != std::string::npos) {
    port = std::stoi(host.substr(colon + 1));
    host = host.substr(0, colon);
  }

#ifndef _WIN32
  struct addrinfo hints{};
  hints.ai_family = AF_INET;
  hints.ai_socktype = SOCK_STREAM;
  struct addrinfo *res = nullptr;
  std::string port_str = std::to_string(port);

  int gai = getaddrinfo(host.c_str(), port_str.c_str(), &hints, &res);
  if (gai != 0 || !res) {
    spdlog::warn("WebSearcher: DNS lookup failed for '{}'", host);
    return "";
  }

  int sock = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
  if (sock < 0) {
    freeaddrinfo(res);
    return "";
  }

  struct timeval tv{};
  tv.tv_sec = 15;
  setsockopt(sock, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
  setsockopt(sock, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));

  if (connect(sock, res->ai_addr, res->ai_addrlen) < 0) {
    spdlog::warn("WebSearcher: connect failed for '{}'", host);
    close(sock);
    freeaddrinfo(res);
    return "";
  }
  freeaddrinfo(res);

  std::ostringstream req;
  req << "GET " << path << " HTTP/1.0\r\n";
  req << "Host: " << host << "\r\n";
  req << "User-Agent: neaigon/1.0 (knowledge-acquisition)\r\n";
  req << "Accept: text/html,text/plain,application/json,*/*\r\n";
  req << "Connection: close\r\n";
  req << "\r\n";

  std::string req_str = req.str();
  send(sock, req_str.c_str(), req_str.size(), 0);

  std::string response;
  char buf[8192];
  ssize_t n;
  while ((n = recv(sock, buf, sizeof(buf) - 1, 0)) > 0) {
    buf[n] = '\0';
    response += buf;
  }
  close(sock);
#else
  return "";
#endif

  if (response.empty())
    return "";

  auto header_end = response.find("\r\n\r\n");
  if (header_end == std::string::npos)
    return "";
  std::string headers = response.substr(0, header_end);
  std::string body = response.substr(header_end + 4);

  // Check for redirect
  std::string lower_headers = headers;
  std::transform(lower_headers.begin(), lower_headers.end(),
                 lower_headers.begin(), ::tolower);
  auto loc = lower_headers.find("location: ");
  if (loc != std::string::npos) {
    loc += 10;
    auto end = lower_headers.find("\r\n", loc);
    std::string new_url = lower_headers.substr(loc, end - loc);
    while (!new_url.empty() &&
           (new_url.front() == ' ' || new_url.front() == '\t'))
      new_url.erase(0, 1);
    while (!new_url.empty() &&
           (new_url.back() == ' ' || new_url.back() == '\t' ||
            new_url.back() == '\r'))
      new_url.pop_back();

    if (new_url.find("http") != 0) {
      std::string scheme = use_ssl ? "https://" : "http://";
      if (new_url[0] == '/')
        new_url = scheme + host + new_url;
      else
        new_url = scheme + host + "/" + new_url;
    }
    return http_get(new_url, max_redirects - 1);
  }

  return body;
}

// ===================================================================
// HTML to Text conversion
// ===================================================================
std::string WebSearcher::html_to_text(const std::string &html) {
  std::string result = html;

  // Remove scripts and styles
  static std::regex script_re("<script[^>]*>[\\s\\S]*?</script>",
                              std::regex::icase);
  static std::regex style_re("<style[^>]*>[\\s\\S]*?</style>",
                             std::regex::icase);
  result = std::regex_replace(result, script_re, "");
  result = std::regex_replace(result, style_re, "");

  // Replace block elements with newlines
  static const char *block_tags[] = {
      "br", "p",  "div", "li",      "tr",      "h1",     "h2",     "h3",
      "h4", "h5", "h6",  "section", "article", "header", "footer", nullptr};

  for (int i = 0; block_tags[i]; ++i) {
    std::string tag = block_tags[i];
    std::regex open_re("<" + tag + "[^>]*>", std::regex::icase);
    std::regex close_re("</" + tag + ">", std::regex::icase);
    result = std::regex_replace(result, open_re, "\n");
    result = std::regex_replace(result, close_re, "\n");
  }

  // Remove remaining tags
  static std::regex tag_re("<[^>]+>");
  result = std::regex_replace(result, tag_re, "");

  // Collapse whitespace
  result = std::regex_replace(result, std::regex("[ \\t]+"), " ");
  result = std::regex_replace(result, std::regex("\\n{3,}"), "\n\n");

  // Trim
  size_t start = result.find_first_not_of(" \t\n\r");
  if (start == std::string::npos)
    return "";
  size_t end = result.find_last_not_of(" \t\n\r");
  return result.substr(start, end - start + 1);
}

// ===================================================================
// DuckDuckGo search
// ===================================================================
std::vector<WebResult> WebSearcher::search(const std::string &query,
                                           int max_results) {
  std::vector<WebResult> results;

  std::string encoded_query = query;
  for (auto &c : encoded_query) {
    if (c == ' ')
      c = '+';
  }
  std::string safe_query;
  for (char c : encoded_query) {
    if (std::isalnum(c) || c == '+' || c == '-' || c == '_' || c == '.')
      safe_query += c;
    else {
      char hex[4];
      snprintf(hex, sizeof(hex), "%%%02X", static_cast<unsigned char>(c));
      safe_query += hex;
    }
  }

  std::string ddg_url =
      "https://html.duckduckgo.com/html/?q=" + safe_query + "&kl=us-en";

  std::string html = http_get(ddg_url);
  if (html.empty()) {
    spdlog::warn("WebSearcher: DuckDuckGo search returned empty for '{}'",
                 query);
    return results;
  }

  // Parse DuckDuckGo HTML results
  static std::regex link_re(
      "<a[^>]*class=\"result__a\"[^>]*href=\"([^\"]*)\"[^>]*>([\\s\\S]*?)</a>",
      std::regex::icase);
  static std::regex snippet_re(
      "<a[^>]*class=\"result__snippet\"[^>]*>([\\s\\S]*?)</a>",
      std::regex::icase);

  auto link_begin = std::sregex_iterator(html.begin(), html.end(), link_re);
  auto link_end = std::sregex_iterator();

  static std::regex strip_tags_re("<[^>]+>");

  for (auto it = link_begin;
       it != link_end && (int)results.size() < max_results; ++it) {
    WebResult result;
    result.url = (*it)[1].str();
    result.title = (*it)[2].str();

    result.title = std::regex_replace(result.title, strip_tags_re, "");
    size_t s = result.title.find_first_not_of(" \t\n\r");
    size_t e = result.title.find_last_not_of(" \t\n\r");
    if (s != std::string::npos && e != std::string::npos)
      result.title = result.title.substr(s, e - s + 1);
    else
      result.title = "";

    if (result.title.empty() ||
        result.url.find("duckduckgo.com") != std::string::npos)
      continue;

    result.trust_level = url_trust_level(result.url);

    std::smatch sm;
    std::string after = html.substr(it->position());
    if (std::regex_search(after, sm, snippet_re)) {
      result.snippet = sm[1].str();
      result.snippet = std::regex_replace(result.snippet, strip_tags_re, "");
    }

    results.push_back(result);
  }

  std::sort(results.begin(), results.end(),
            [](const WebResult &a, const WebResult &b) {
              return a.trust_level > b.trust_level;
            });

  return results;
}

// ===================================================================
// Fetch and cache
// ===================================================================
std::string WebSearcher::fetch(const std::string &url) {
  auto it = cache_.find(url);
  if (it != cache_.end())
    return it->second;

  std::string raw_html = http_get(url);
  if (raw_html.empty())
    return "";

  std::string text = html_to_text(raw_html);

  if (text.size() > 50000)
    text = text.substr(0, 50000) + "\n\n[... truncated for length ...]";

  cache_[url] = text;
  return text;
}

void WebSearcher::clear_cache() { cache_.clear(); }

} // namespace neaigon