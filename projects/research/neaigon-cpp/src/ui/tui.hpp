#pragma once

#include <atomic>
#include <chrono>
#include <deque>
#include <mutex>
#include <string>
#include <termios.h>
#include <vector>

namespace neaigon {

// -------------------------------------------------------------------
// Dashboard statistics structure
// -------------------------------------------------------------------
struct TuiDashboard {
  int commands_known = 0;
  int experiments_pending = 0;
  int functions_discovered = 0;
  int functions_learned = 0;
  int patterns_count = 0;
  int chains_count = 0;
  int skills_mastered = 0;
  int skills_total = 0;
  int graph_edges = 0;
  int hypotheses_total = 0;
  int cycles_run = 0;
  int errors = 0;
  std::string last_action;
  std::string model_name;
  int thread_count = 0;
  bool recording = true;
  std::vector<std::string> recent_answers;
  std::vector<double> cost_history;
  std::vector<int> learning_velocity;
};

// -------------------------------------------------------------------
// TUI Renderer — ANSI terminal dashboard with live stats + log
// Activated via --tui flag.
// -------------------------------------------------------------------
class TuiRenderer {
public:
  TuiRenderer();
  ~TuiRenderer();

  void init();
  void shutdown();

  void update_dashboard(const TuiDashboard &dash);

  void add_log(const std::string &line);

  void render();

  std::string poll_input();

private:
  void enter_raw_mode();
  void restore_terminal();
  void write_str(const std::string &s);

  void clear_screen();
  void move_cursor(int row, int col);
  void set_fg(int color);
  void set_bg(int color);
  void reset_attrs();

  std::string bar(char fill, int len, int width);
  void draw_box(int top, int left, int h, int w);
  void center_text(int row, const std::string &text);
  void right_text(int row, int right_col, const std::string &text);
  void draw_sparkline(int row, int col, const std::vector<int> &data, int width);
  void draw_help_overlay();

  int term_rows_ = 24;
  int term_cols_ = 80;
  bool initialized_ = false;
  bool raw_mode_ = false;
  struct termios old_termios_;

  TuiDashboard dashboard_;
  mutable std::mutex dash_mutex_;

  std::deque<std::string> log_lines_;
  mutable std::mutex log_mutex_;
  static constexpr int MAX_LOG = 2000;

  std::string input_;
  mutable std::mutex input_mutex_;

  std::chrono::steady_clock::time_point start_;

  int last_log_idx_ = 0;

  bool show_help_ = false;
  bool collapse_left_ = false;
  bool collapse_mid_ = false;
  bool collapse_right_ = false;

  bool stdin_ready();
  char read_char();
};

} // namespace neaigon