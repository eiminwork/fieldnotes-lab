#include "engine/cognitive_loop.hpp"
#include "knowledge/knowledge_acquisition_manager.hpp"
#include "learning/sdk_explorer.hpp"
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <spdlog/spdlog.h>

namespace neaigon {

void CognitiveEngine::offline_explore() {
  spdlog::info("CognitiveEngine: offline exploration — scanning local SDKs");
  sdk_explorer_->explore_all();
  auto pending = sdk_explorer_->pending_functions();
  int verified = 0;
  for (const auto &f : pending) {
    if (verified >= 20)
      break;
    std::string lang;
    std::string func_name = f;
    auto colon = f.find(':');
    if (colon != std::string::npos) {
      lang = f.substr(0, colon);
      func_name = f.substr(colon + 1);
    }
    if (lang.empty())
      continue;
    DocClaim claim;
    claim.subject = func_name;
    claim.action = func_name;
    claim.confidence = 0.3;
    auto result = deep_verifier_->verify_claim(claim, lang);
    if (result.all_passed) {
      deep_verifier_->store_verification(result);
      verified++;
    }
  }
  spdlog::info("Offline exploration: deep-verified {} functions", verified);
}

DocClaim
CognitiveEngine::web_claim_to_doc_claim(const json &j,
                                        const std::string &source_url) {
  DocClaim claim;
  claim.subject = j.value("subject", "");
  claim.predicate = j.value("predicate", "");
  claim.action = j.value("action", "");
  claim.object = j.value("object", "");
  claim.returns = j.value("returns", "");
  claim.source_format = "web";
  claim.confidence = j.value("confidence", 0.9);

  if (j.contains("parameters") && j["parameters"].is_array()) {
    for (const auto &p : j["parameters"])
      claim.parameters.push_back(p.get<std::string>());
  }

  return claim;
}

std::string CognitiveEngine::run_claim_extractor(const std::string &content,
                                                  const std::string &url,
                                                  const std::string &language) {
  std::string tmp_path =
      "/tmp/neaigon_webpage_" + std::to_string(std::rand() % 1000000) + ".txt";
  FILE *fp = fopen(tmp_path.c_str(), "w");
  if (!fp)
    return "";
  fwrite(content.c_str(), 1, content.size(), fp);
  fclose(fp);

  std::string extractor_path = "src/web_claim_extractor.py";
  std::string cmd = "python3 " + extractor_path + " --file " + tmp_path +
                    " --language " + language;
  if (!url.empty())
    cmd += " --url " + url;

  Action act;
  act.command = "bash";
  act.args = {"-c", cmd + " 2>/dev/null"};
  act.timeout_seconds = 60;

  auto obs = sandbox_->execute(act);
  std::remove(tmp_path.c_str());

  return obs.stdout_str;
}

void CognitiveEngine::research_and_verify(const std::string &topic,
                                           const std::string &language_hint) {
  spdlog::info("CognitiveEngine: researching '{}' (lang={})", topic,
               language_hint);

  if (offline_mode_ || !web_searcher_) {
    spdlog::info("Research: offline mode — using local exploration");
    offline_explore();
    return;
  }

  std::string query = topic + " API documentation";
  if (!language_hint.empty())
    query += " " + language_hint;
  auto results = web_searcher_->search(query, 5);
  spdlog::info("Research: found {} search results for '{}'", results.size(),
               query);

  if (results.empty()) {
    spdlog::warn("Research: no results, falling back to offline");
    offline_explore();
    return;
  }

  int total_claims = 0;
  int total_verified = 0;
  int total_refuted = 0;

  for (size_t i = 0; i < std::min(results.size(), size_t(3)); ++i) {
    const auto &r = results[i];
    std::string content = web_searcher_->fetch(r.url);
    if (content.empty())
      continue;

    std::string lang = language_hint.empty() ? "python" : language_hint;
    std::string json_output = run_claim_extractor(content, r.url, lang);
    if (json_output.empty())
      continue;

    json parsed;
    try {
      parsed = json::parse(json_output);
    } catch (...) {
      continue;
    }

    if (!parsed.contains("claims") || !parsed["claims"].is_array())
      continue;
    auto claims = parsed["claims"];
    int page_claims = 0;

    for (const auto &cj : claims) {
      if (!cj.contains("subject"))
        continue;
      DocClaim claim = web_claim_to_doc_claim(cj, r.url);
      if (claim.subject.empty())
        continue;

      page_claims++;
      total_claims++;

      knowledge_acq_->process_claim(claim);

      auto result = deep_verifier_->verify_claim(claim, lang);
      if (result.all_passed) {
        deep_verifier_->store_verification(result);
        total_verified++;
      } else if (!result.observed_return_type.empty()) {
        deep_verifier_->store_verification(result);
        total_verified++;
        if (!result.refuted_behaviors.empty())
          total_refuted++;
      }
    }

    spdlog::info("Research: page {} extracted {} claims from '{}' (trust={})",
                 i + 1, page_claims, r.title, r.trust_level);
  }

  spdlog::info("Research: COMPLETE — {} claims, {} verified, {} refuted",
               total_claims, total_verified, total_refuted);
}

} // namespace neaigon