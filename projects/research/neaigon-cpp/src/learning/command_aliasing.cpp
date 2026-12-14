#include "learning/command_aliasing.hpp"
#include <algorithm>
#include <cmath>
#include <set>
#include <spdlog/spdlog.h>

namespace neaigon {

CommandAliasing::CommandAliasing(CausalModel &model) : model_(model) {}

std::vector<std::pair<std::string, std::string>>
CommandAliasing::known_aliases() {
  // === Phase 2: No hardcoded alias pairs ===
  // Aliases are discovered entirely from the causal graph by comparing
  // option sets using Jaccard similarity. This function returns an
  // empty list — the engine discovers aliases from scratch via scan_all().
  return {};
}

double CommandAliasing::compute_similarity(const std::string &out_a,
                                           const std::string &out_b) const {
  if (out_a.empty() && out_b.empty())
    return 1.0;
  if (out_a.empty() || out_b.empty())
    return 0.0;

  // Simple character-level similarity
  size_t max_len = std::max(out_a.size(), out_b.size());
  if (max_len == 0)
    return 1.0;

  // Count matching characters in same positions
  size_t matches = 0;
  for (size_t i = 0; i < std::min(out_a.size(), out_b.size()); i++) {
    if (out_a[i] == out_b[i])
      matches++;
  }

  return static_cast<double>(matches) / max_len;
}

CommandAliasing::AliasResult
CommandAliasing::check_aliases(const std::string &cmd_a,
                               const std::string &cmd_b) {
  AliasResult result;
  result.cmd_a = cmd_a;
  result.cmd_b = cmd_b;

  // Check if both commands exist in the graph
  if (!model_.has_node(cmd_a) || !model_.has_node(cmd_b)) {
    result.is_alias = false;
    result.output_similarity = 0.0;
    return result;
  }

  // Get predictions for both commands
  auto pred_a = model_.predict(cmd_a);
  auto pred_b = model_.predict(cmd_b);

  // Compare edge targets (options known for each command)
  std::set<std::string> edges_a, edges_b;
  for (const auto &[target, edge] : pred_a) {
    edges_a.insert(target);
  }
  for (const auto &[target, edge] : pred_b) {
    edges_b.insert(target);
  }

  // Compute Jaccard similarity of option sets
  std::set<std::string> intersection, union_set;
  for (const auto &e : edges_a) {
    if (edges_b.count(e))
      intersection.insert(e);
    union_set.insert(e);
  }
  for (const auto &e : edges_b) {
    union_set.insert(e);
  }

  double jaccard =
      union_set.empty()
          ? 0.0
          : static_cast<double>(intersection.size()) / union_set.size();

  result.output_similarity = jaccard;
  result.evidence = "Shared " + std::to_string(intersection.size()) + " of " +
                    std::to_string(union_set.size()) + " options";
  result.is_alias = jaccard > 0.6;

  spdlog::debug("CommandAliasing: {} vs {} similarity={:.3f}", cmd_a, cmd_b,
                jaccard);
  return result;
}

std::vector<CommandAliasing::AliasResult> CommandAliasing::scan_all() {
  std::vector<AliasResult> results;

  // Phase 2: Discover aliases entirely from the causal graph
  // Instead of iterating a hardcoded list, we:
  // 1. Get all commands known in the graph
  // 2. Compare each pair using Jaccard similarity of their option sets
  // 3. Report pairs with similarity > 0.6 as potential aliases
  auto commands = model_.get_commands();

  if (commands.size() > 1) {
    // Use a simple bitmap to avoid rechecking pairs
    size_t n = commands.size();
    std::vector<bool> checked_matrix(n * n, false);

    for (size_t i = 0; i < n; ++i) {
      for (size_t j = i + 1; j < n; ++j) {
        size_t idx = i * n + j;
        if (checked_matrix[idx])
          continue;
        checked_matrix[idx] = true;

        stats_.pairs_checked++;
        auto result = check_aliases(commands[i], commands[j]);
        if (result.is_alias) {
          results.push_back(result);
          stats_.aliases_found++;
          spdlog::info("CommandAliasing: discovered alias '{}' <-> '{}' "
                       "(similarity={:.2f})",
                       commands[i], commands[j], result.output_similarity);
        }
      }
    }
  }

  spdlog::info("CommandAliasing: checked {} pairs from {} commands, "
               "found {} aliases",
               stats_.pairs_checked, commands.size(), stats_.aliases_found);
  return results;
}

void CommandAliasing::store_alias(const AliasResult &result) {
  if (!result.is_alias)
    return;

  // Check if this alias edge already exists to avoid duplicates
  std::string alias_id = "alias:" + result.cmd_a + "_" + result.cmd_b;
  if (model_.has_node(alias_id))
    return;

  model_.ensure_node(alias_id, NodeType::CONCEPT,
                     "alias: " + result.cmd_a + " = " + result.cmd_b);

  // Add bidirectional alias edges
  model_.add_edge(result.cmd_a, result.cmd_b, "alias_of", ProvenanceType::PATTERN_INFERRED);
  model_.add_edge(result.cmd_b, result.cmd_a, "alias_of", ProvenanceType::PATTERN_INFERRED);

  // Link to alias concept
  model_.add_edge(result.cmd_a, alias_id, "alias_of", ProvenanceType::PATTERN_INFERRED);
  model_.add_edge(result.cmd_b, alias_id, "alias_of", ProvenanceType::PATTERN_INFERRED);

  stats_.stored_in_graph++;
  spdlog::info("CommandAliasing: stored alias '{}' <-> '{}' in graph",
               result.cmd_a, result.cmd_b);
}

} // namespace neaigon