#include "ui/tui.hpp"
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <ctime>
#include <spdlog/sinks/base_sink.h>
#include <spdlog/spdlog.h>
#include <sstream>
#include <sys/ioctl.h>
#include <unistd.h>

namespace neaigon {

// ─── ANSI helpers ─────────────────────────────────────────────────

static const char *ESC = "\x1b[";

// Custom spdlog sink that feeds TUI activity log
class TuiLogSink : public spdlog::sinks::base_sink<std::mutex> {
public:
  explicit TuiLogSink(TuiRenderer *tui) : tui_(tui) {}

protected:
  void sink_it_(const spdlog::details::log_msg &msg) override {
    auto now =
        std::chrono::system_clock::to_time_t(std::chrono::system_clock::now());
    struct tm tm_buf;
    localtime_r(&now, &tm_buf);
    char ts[16];
    snprintf(ts, sizeof(ts), "%02d:%02d:%02d", tm_buf.tm_hour, tm_buf.tm_min,
             tm_buf.tm_sec);

    std::string payload(msg.payload.data(), msg.payload.size());
    const char *level_name = "?";
    switch (msg.level) {
    case spdlog::level::info:
      level_name = "I";
      break;
    case spdlog::level::warn:
      level_name = "W";
      break;
    case spdlog::level::err:
      level_name = "E";
      break;
    case spdlog::level::debug:
      level_name = "D";
      break;
    default:
      break;
    }
    tui_->add_log(std::string("[") + ts + " " + level_name + "] " + payload);
  }
  void flush_() override {}

private:
  TuiRenderer *tui_;
};

TuiRenderer::TuiRenderer() : start_(std::chrono::steady_clock::now()) {}
TuiRenderer::~TuiRenderer() { shutdown(); }

void TuiRenderer::write_str(const std::string &s) {
  write(STDOUT_FILENO, s.c_str(), s.size());
}

// ─── Raw mode ─────────────────────────────────────────────────────

void TuiRenderer::enter_raw_mode() {
  if (raw_mode_)
    return;
  tcgetattr(STDIN_FILENO, &old_termios_);
  struct termios raw = old_termios_;
  raw.c_lflag &= ~(ECHO | ICANON | IEXTEN | ISIG);
  raw.c_iflag &= ~(IXON | ICRNL | BRKINT | INPCK | ISTRIP);
  raw.c_oflag &= ~(OPOST);
  raw.c_cc[VMIN] = 0;
  raw.c_cc[VTIME] = 1;
  tcsetattr(STDIN_FILENO, TCSAFLUSH, &raw);
  raw_mode_ = true;

  write_str(std::string(ESC) + "?1049h"); // alt screen
  write_str(std::string(ESC) + "?25l");   // hide cursor
}

void TuiRenderer::restore_terminal() {
  if (!raw_mode_)
    return;
  write_str(std::string(ESC) + "?25h");   // show cursor
  write_str(std::string(ESC) + "?1049l"); // restore screen
  tcsetattr(STDIN_FILENO, TCSAFLUSH, &old_termios_);
  raw_mode_ = false;
}

// ─── Init / shutdown ──────────────────────────────────────────────

void TuiRenderer::init() {
  if (initialized_)
    return;
  struct winsize ws;
  if (ioctl(STDOUT_FILENO, TIOCGWINSZ, &ws) != -1) {
    term_rows_ = ws.ws_row;
    term_cols_ = ws.ws_col;
  }
  enter_raw_mode();
  initialized_ = true;

  // Install custom spdlog sink that feeds TUI activity log
  auto logger = spdlog::get("neaigon");
  if (logger) {
    auto sink = std::make_shared<TuiLogSink>(this);
    sink->set_level(spdlog::level::info);
    logger->sinks().push_back(sink);
  }
}

void TuiRenderer::shutdown() {
  if (!initialized_)
    return;
  reset_attrs();
  clear_screen();
  move_cursor(0, 0);
  restore_terminal();
  initialized_ = false;
}

// ─── Dashboard / Log (thread-safe) ────────────────────────────────

void TuiRenderer::update_dashboard(const TuiDashboard &dash) {
  std::lock_guard<std::mutex> lk(dash_mutex_);
  dashboard_ = dash;
}

void TuiRenderer::add_log(const std::string &line) {
  std::lock_guard<std::mutex> lk(log_mutex_);
  log_lines_.push_back(line);
  while ((int)log_lines_.size() > MAX_LOG)
    log_lines_.pop_front();
}

// ─── Non-blocking input ───────────────────────────────────────────

bool TuiRenderer::stdin_ready() {
  fd_set fds;
  FD_ZERO(&fds);
  FD_SET(STDIN_FILENO, &fds);
  struct timeval tv = {0, 0};
  return select(STDIN_FILENO + 1, &fds, nullptr, nullptr, &tv) > 0;
}

char TuiRenderer::read_char() {
  char c = 0;
  read(STDIN_FILENO, &c, 1);
  return c;
}

std::string TuiRenderer::poll_input() {
  bool have_line = false;
  bool in_escape = false;
  while (stdin_ready()) {
    char c = read_char();
    if (c == 0)
      continue;
    if (in_escape) {
      if ((unsigned char)c >= 0x40 && (unsigned char)c <= 0x7E)
        in_escape = false;
      continue;
    }
    if (c == '\x1b') {
      in_escape = true;
      continue;
    }
    if (c == '\n' || c == '\r') {
      have_line = true;
      break;
    } else if (c == 127 || c == '\b') {
      std::lock_guard<std::mutex> lk(input_mutex_);
      if (!input_.empty())
        input_.pop_back();
    } else if (c == 3) { // Ctrl-C
      std::lock_guard<std::mutex> lk(input_mutex_);
      input_ = "exit";
      have_line = true;
      break;
    } else if (c == '?') {
      show_help_ = !show_help_;
    } else if (c == '1') {
      collapse_left_ = !collapse_left_;
    } else if (c == '2') {
      collapse_mid_ = !collapse_mid_;
    } else if (c == '3') {
      collapse_right_ = !collapse_right_;
    } else if (c >= 32 && c <= 126) {
      std::lock_guard<std::mutex> lk(input_mutex_);
      input_ += c;
    }
  }

  if (have_line) {
    std::lock_guard<std::mutex> lk(input_mutex_);
    if (input_.empty())
      return "";
    std::string s = input_;
    input_.clear();
    return s;
  }
  return "";
}

// ─── ANSI drawing ─────────────────────────────────────────────────

void TuiRenderer::clear_screen() {
  write_str(std::string(ESC) + "2J");
  move_cursor(0, 0);
}

void TuiRenderer::move_cursor(int row, int col) {
  char b[32];
  snprintf(b, sizeof(b), "%s%d;%dH", ESC, row + 1, col + 1);
  write_str(b);
}

void TuiRenderer::set_fg(int c) {
  char b[16];
  snprintf(b, sizeof(b), "%s%dm", ESC, c);
  write_str(b);
}

void TuiRenderer::set_bg(int c) {
  char b[16];
  snprintf(b, sizeof(b), "%s%dm", ESC, c);
  write_str(b);
}

void TuiRenderer::reset_attrs() { write_str(std::string(ESC) + "0m"); }

static int display_width(const std::string &s) {
  int w = 0;
  for (unsigned char c : s) {
    if (c < 0x80 || c >= 0xC0) w++;
  }
  return w;
}

static std::string truncate_width(const std::string &s, int maxw) {
  if (display_width(s) <= maxw) return s;
  int w = 0;
  for (size_t i = 0; i < s.size(); ++i) {
    unsigned char c = s[i];
    if (c < 0x80 || c >= 0xC0) {
      if (w >= maxw) return s.substr(0, i);
      w++;
    }
  }
  return s;
}

std::string TuiRenderer::bar(char fill, int len, int width) {
  if (len < 0)
    len = 0;
  if (len > width)
    len = width;
  return std::string(len, fill) + std::string(width - len, ' ');
}

void TuiRenderer::draw_box(int top, int left, int h, int w) {
  if (h < 2 || w < 2)
    return;
  move_cursor(top, left);
  write_str("┌");
  for (int i = 0; i < w - 2; i++)
    write_str("─");
  write_str("┐");
  for (int r = 1; r < h - 1; r++) {
    move_cursor(top + r, left);
    write_str("│");
    move_cursor(top + r, left + w - 1);
    write_str("│");
  }
  move_cursor(top + h - 1, left);
  write_str("└");
  for (int i = 0; i < w - 2; i++)
    write_str("─");
  write_str("┘");
}

void TuiRenderer::draw_sparkline(int row, int col, const std::vector<int> &data, int width) {
  if (data.empty() || width < 2) return;
  int maxv = *std::max_element(data.begin(), data.end());
  int minv = *std::min_element(data.begin(), data.end());
  if (maxv == minv) maxv = minv + 1;
  for (int i = 0; i < width; ++i) {
    int idx = std::min(i, (int)data.size() - 1);
    int h = (data[idx] - minv) * 4 / (maxv - minv);
    move_cursor(row + 4 - h, col + i);
    set_fg(32);
    write_str("█");
  }
  reset_attrs();
}

void TuiRenderer::draw_help_overlay() {
  int w = 60;
  int h = 16;
  int r = (term_rows_ - h) / 2;
  int c = (term_cols_ - w) / 2;
  set_fg(37);
  set_bg(44);
  for (int row = r; row < r + h; ++row) {
    move_cursor(row, c);
    for (int i = 0; i < w; ++i) write_str(" ");
  }
  move_cursor(r, c + 2);
  write_str("Help / Controls");
  move_cursor(r + 1, c + 2);
  write_str("?            Toggle this help overlay");
  move_cursor(r + 2, c + 2);
  write_str("1            Toggle stats panel");
  move_cursor(r + 3, c + 2);
  write_str("2            Toggle activity log panel");
  move_cursor(r + 4, c + 2);
  write_str("3            Toggle knowledge answers panel");
  move_cursor(r + 5, c + 2);
  write_str("enter        Submit input");
  move_cursor(r + 6, c + 2);
  write_str("Ctrl-C       Exit");
  move_cursor(r + 8, c + 2);
  write_str("Panel legend:");
  move_cursor(r + 9, c + 2);
  write_str("Left  — Stats with cost bars & sparkline");
  move_cursor(r + 10, c + 2);
  write_str("Mid   — Activity log");
  move_cursor(r + 11, c + 2);
  write_str("Right — Knowledge answers");
  move_cursor(r + 12, c + 2);
  write_str("Bottom bar — Status & uptime");
  reset_attrs();
}

void TuiRenderer::center_text(int row, const std::string &text) {
  move_cursor(row, std::max(0, (term_cols_ - display_width(text)) / 2));
  write_str(text);
}

void TuiRenderer::right_text(int row, int right_col, const std::string &text) {
  move_cursor(row, std::max(0, right_col - display_width(text)));
  write_str(text);
}

// ─── MAIN RENDER ──────────────────────────────────────────────────

void TuiRenderer::render() {
  if (!initialized_)
    return;

  struct winsize ws;
  if (ioctl(STDOUT_FILENO, TIOCGWINSZ, &ws) != -1) {
    term_rows_ = ws.ws_row;
    term_cols_ = ws.ws_col;
  }

  TuiDashboard dash;
  {
    std::lock_guard<std::mutex> lk(dash_mutex_);
    dash = dashboard_;
  }

  std::deque<std::string> logs;
  {
    std::lock_guard<std::mutex> lk(log_mutex_);
    logs = log_lines_;
  }

  auto now = std::chrono::steady_clock::now();
  int uptime =
      std::chrono::duration_cast<std::chrono::seconds>(now - start_).count();
  int h = uptime / 3600, m = (uptime % 3600) / 60, s = uptime % 60;

  std::string inp;
  {
    std::lock_guard<std::mutex> lk(input_mutex_);
    inp = input_;
  }

  if (show_help_) {
    draw_help_overlay();
    fflush(stdout);
    return;
  }

  move_cursor(0, 0);

  set_fg(37);
  set_bg(45);
  std::string title =
      " ⚡ neaigon v0.1.0  │  Autonomous Causal Learning Engine  │  ";
  char buf[64];
  snprintf(buf, sizeof(buf), "Uptime %02d:%02d:%02d  ", h, m, s);
  title += buf;
  while (display_width(title) < term_cols_)
    title += ' ';
  write_str(truncate_width(title, term_cols_));
  reset_attrs();

  set_fg(96);
  move_cursor(1, 0);
  char info[256];
  snprintf(info, sizeof(info),
           "  Model: %s  │  Workers: %d  │  DB: neaigon.db  │  Mode: AUTO  ",
           dash.model_name.empty() ? "?" : dash.model_name.c_str(),
           dash.thread_count);
  std::string is(info);
  while (display_width(is) < term_cols_)
    is += ' ';
  write_str(truncate_width(is, term_cols_));
  reset_attrs();

  int body_top = 2;
  int body_bot = term_rows_ - 3;
  if (body_bot < body_top + 3) body_bot = body_top + 3;
  int body_h = body_bot - body_top;

  int left_w = collapse_left_ ? 1 : std::max(22, term_cols_ / 4);
  int right_w = collapse_right_ ? 1 : std::max(18, term_cols_ / 5);
  int mid_w = collapse_mid_ ? 1 : term_cols_ - left_w - right_w - 2;
  if (mid_w < 2) mid_w = 2;
  if (left_w < 2) left_w = 2;
  if (right_w < 2) right_w = 2;

  if (!collapse_left_) {
    draw_box(body_top, 0, body_h + 1, left_w);
    set_fg(93);
    move_cursor(body_top, 3);
    write_str(" 📊 STATS ");
    reset_attrs();

    struct Stat {
      const char *lbl;
      int val;
      int maxv;
      int col;
    };
    Stat stats[] = {
        {"Commands", dash.commands_known, 5000, 92},
        {"Experiments", dash.experiments_pending, 120, 94},
        {"Funcs found", dash.functions_discovered, 3000, 96},
        {"Funcs learn", dash.functions_learned, 2000, 36},
        {"Patterns", dash.patterns_count, 200, 33},
        {"Chains", dash.chains_count, 100, 35},
        {"Skills", dash.skills_mastered, std::max(1, dash.skills_total), 32},
        {"Edges", dash.graph_edges, 5000, 95},
        {"Hypotheses", dash.hypotheses_total, 500, 91},
    };

    int y = body_top + 1;
    for (auto &st : stats) {
      y++;
      if (y >= body_top + body_h)
        break;
      move_cursor(y, 1);
      set_fg(37);
      write_str(st.lbl);
      int bw = left_w - display_width(st.lbl) - 2 - 6;
      if (bw < 4) bw = 4;
      int fill = 0;
      if (st.maxv > 0)
        fill = (st.val * bw) / st.maxv;
      if (fill > bw)
        fill = bw;
      move_cursor(y, 2 + display_width(st.lbl));
      set_fg(st.col);
      for (int i = 0; i < fill; i++)
        write_str("█");
      set_fg(90);
      for (int i = fill; i < bw; i++)
        write_str("░");
      char vb[16];
      snprintf(vb, sizeof(vb), "%d", st.val);
      move_cursor(y, left_w - display_width(vb) - 2);
      set_fg(97);
      write_str(vb);
      reset_attrs();
    }

    if (!dash.cost_history.empty()) {
      y++;
      if (y < body_top + body_h) {
        move_cursor(y, 1);
        set_fg(93);
        write_str("Cost est");
        reset_attrs();
        int bw = left_w - 9;
        double latest = dash.cost_history.back();
        int fill = static_cast<int>((latest / 10.0) * bw);
        if (fill < 0) fill = 0;
        if (fill > bw) fill = bw;
        move_cursor(y, 9);
        set_fg(91);
        for (int i = 0; i < fill; ++i) write_str("█");
        set_fg(90);
        for (int i = fill; i < bw; ++i) write_str("░");
      }
    }

    if (!dash.learning_velocity.empty()) {
      y++;
      if (y < body_top + body_h - 2) {
        move_cursor(y, 1);
        set_fg(32);
        write_str("Velocity");
        reset_attrs();
        draw_sparkline(y + 1, 1, dash.learning_velocity, left_w - 2);
      }
    }

    {
      char cy[32];
      snprintf(cy, sizeof(cy), "Cycle: %d", dash.cycles_run);
      move_cursor(body_top + body_h - 1, 2);
      set_fg(96);
      write_str(cy);
      reset_attrs();
    }
  }

  if (!collapse_mid_) {
    int mid_left = left_w + (collapse_left_ ? 0 : 1);
    draw_box(body_top, mid_left, body_h + 1, mid_w);
    set_fg(93);
    move_cursor(body_top, mid_left + 3);
    write_str(" 📜 ACTIVITY LOG ");
    reset_attrs();

    int vis = body_h - 1;
    int start_idx = std::max(0, (int)logs.size() - vis);

    for (int i = 0; i < vis; i++) {
      int li = start_idx + i;
      move_cursor(body_top + 1 + i, mid_left + 2);
      if (li >= 0 && li < (int)logs.size()) {
        const auto &line = logs[li];
        int maxw = mid_w - 3;
        if (line.find(" I]") != std::string::npos) {
          if (line.find("✓") != std::string::npos ||
              line.find("verified") != std::string::npos)
            set_fg(92);
          else
            set_fg(37);
        } else if (line.find(" W]") != std::string::npos ||
                   line.find("✗") != std::string::npos)
          set_fg(93);
        else if (line.find(" E]") != std::string::npos)
          set_fg(91);
        else if (line.find(" D]") != std::string::npos)
          set_fg(90);
        else
          set_fg(37);

        if (display_width(line) <= maxw) {
          write_str(line);
          int rem = maxw - display_width(line);
          if (rem > 0)
            write_str(std::string(rem, ' '));
        } else {
          write_str(truncate_width(line, maxw - 1) + "…");
        }
      } else {
        write_str(std::string(mid_w - 3, ' '));
      }
    }
    reset_attrs();
  }

  if (!collapse_right_) {
    int right_left = term_cols_ - right_w;
    if (!collapse_mid_) right_left -= 1;
    draw_box(body_top, right_left, body_h + 1, right_w);
    set_fg(93);
    move_cursor(body_top, right_left + 3);
    write_str(" 🧠 ANSWERS ");
    reset_attrs();

    int vis = body_h - 1;
    for (int i = 0; i < vis && i < (int)dash.recent_answers.size(); ++i) {
      const auto &ans = dash.recent_answers[i];
      move_cursor(body_top + 1 + i, right_left + 2);
      int maxw = right_w - 3;
      set_fg(36);
      write_str(truncate_width(ans, maxw - 1));
      reset_attrs();
      int rem = maxw - display_width(ans);
      if (rem > 0)
        write_str(std::string(rem, ' '));
    }
  }

  int status_y = term_rows_ - 2;
  set_fg(30);
  set_bg(47);
  move_cursor(status_y, 0);
  char sts[256];
  snprintf(sts, sizeof(sts),
           " Uptime %02d:%02d:%02d  │  Cycles %d  │  Errors %d  │  %s ",
           h, m, s, dash.cycles_run, dash.errors,
           dash.recording ? "🟢 Recording" : "⏸ Paused");
  std::string st(sts);
  while (display_width(st) < term_cols_)
    st += ' ';
  write_str(truncate_width(st, term_cols_));
  reset_attrs();

  move_cursor(term_rows_ - 1, 0);
  set_fg(93);
  write_str(" > " + inp);
  int iw = 3 + display_width(inp);
  if (iw < term_cols_)
    write_str(std::string(term_cols_ - iw, ' '));
  reset_attrs();

  fflush(stdout);
}

} // namespace neaigon