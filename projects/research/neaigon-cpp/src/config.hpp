#pragma once

#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace neaigon {

struct EngineConfig {
  std::string sandbox_rootfs_path = "/var/sandbox/rootfs";
  std::string experiments_default_dir = "/tmp";
  std::string experiments_default_file = "/etc/passwd";
  int experiments_timeout_seconds = 10;
  int experiments_retry_timeout_seconds = 5;
  std::string network_connectivity_check = "1.1.1.1:443";
  int network_connectivity_port = 443;
  std::string pipeline_claim_extractor_path = "src/web_claim_extractor.py";
  int pipeline_claim_extractor_timeout = 60;
  int pipeline_max_search_results = 3;
  int pipeline_max_offline_functions = 20;
  size_t conversation_max_history = 10;
  int learning_cycle_parallel_learning = 15;
  int learning_cycle_knowledge_processing = 10;
  int learning_cycle_chain_discovery = 20;
  int learning_cycle_pattern_mining = 30;
  int learning_cycle_curriculum_refresh = 50;
  int learning_cycle_decay_run = 100;
  int learning_cycle_cross_language = 200;
  int learning_cycle_self_improve = 300;
  double learning_confidence_boost = 1.1;
  double learning_confidence_penalty_hypothesized = 0.7;
  double learning_confidence_penalty_stale = 0.6;
  double learning_decay_half_life_hours = 168.0;
  std::unordered_set<std::string> interactive_skip_list = {
      "bashbug", "vim", "vi", "nano", "emacs", "less", "more",
      "man", "info", "top", "htop", "watch", "screen", "tmux",
      "ssh", "telnet", "ftp", "sftp", "mysql", "psql", "sqlite3",
      "python", "python3", "irb", "ghci", "node", "gdb", "lldb",
      "bc", "dc", "ed", "ex", "view", "rvim", "rview",
  };
  std::unordered_map<std::string, std::string> experiments_retry_values = {
      {"grep", "root"}, {"find", "/tmp"}, {"ls", "/etc/passwd"},
      {"cat", "/etc/passwd"}, {"mkdir", "/tmp/neaigon_testfile"},
      {"touch", "/tmp/neaigon_testfile"}, {"sort", "/etc/passwd"},
      {"head", "/etc/passwd"}, {"tail", "/etc/passwd"},
  };
  std::string experiments_retry_fallback_value = "5";
  bool cost_aware_planning = false;
};

} // namespace neaigon