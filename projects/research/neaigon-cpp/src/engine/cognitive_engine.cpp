#include "engine/cognitive_loop.hpp"
#include "engine/java_sandbox.hpp"
#include "engine/math_sandbox.hpp"
#include "engine/verification_sandbox.hpp"
#include "knowledge/documentation_parser.hpp"
#include "knowledge/knowledge_acquisition_manager.hpp"
#include "knowledge/semantic_extractor.hpp"
#include "knowledge/web_searcher.hpp"
#include "learning/ambiguity_handler.hpp"
#include "learning/chain_learner.hpp"
#include "learning/code_assembler.hpp"
#include "learning/command_aliasing.hpp"
#include "learning/correction_learning.hpp"
#include "learning/counterfactual.hpp"
#include "learning/cross_language_transfer.hpp"
#include "learning/curriculum.hpp"
#include "learning/decay_scheduler.hpp"
#include "learning/error_analyst.hpp"
#include "learning/goal_decomposer.hpp"
#include "learning/hypothesis_verifier.hpp"
#include "learning/integration_test_runner.hpp"
#include "learning/interactive_refiner.hpp"
#include "learning/negative_knowledge.hpp"
#include "learning/pattern_miner.hpp"
#include "learning/property_test.hpp"
#include "learning/sdk_explorer.hpp"
#include "learning/self_improver.hpp"
#include "ui/tui.hpp"
#include "utils/logger.hpp"
#include <arpa/inet.h>
#include <chrono>
#include <iostream>
#include <netinet/in.h>
#include <spdlog/spdlog.h>
#include <sys/socket.h>
#include <unistd.h>

namespace neaigon {

CognitiveEngine::CognitiveEngine(bool auto_mode, EngineConfig config)
    : auto_mode_(auto_mode), config_(std::move(config)) {}
CognitiveEngine::~CognitiveEngine() { stop(); }

void CognitiveEngine::init(const std::string &mp, const std::string &db) {
  Logger::init();
  model_ = std::make_unique<CausalModel>(CausalModel::load_from_db(db));
  memory_ = std::make_unique<PatternMemory>(db);
  sandbox_ = std::make_unique<SandboxManager>(config_.sandbox_rootfs_path);
  planner_ = std::make_unique<Planner>(*model_, *memory_);
  planner_->set_curriculum(curriculum_.get());
  observer_ = std::make_unique<Observer>(*model_, *memory_);
  if (!ollama_model_.empty()) {
    language_ = std::make_unique<LanguageInterface>();
    language_->init("", "", ollama_model_);
  } else {
    language_ = std::make_unique<LanguageInterface>();
  }
  verbalizer_ = std::make_unique<TraceVerbalizer>(*model_, *memory_);
  refiner_ =
      std::make_unique<InteractiveRefiner>(*model_, *memory_, *verbalizer_);
  meta_graph_ =
      std::make_unique<MetaCausalGraph>(MetaCausalGraph::load_from_db(db));
  thread_pool_ = std::make_unique<ThreadPool>(0);
  code_assembler_ = std::make_unique<CodeAssembler>(*sandbox_);
  code_assembler_->set_model(model_.get());
  code_assembler_->set_memory(memory_.get());
  math_sandbox_ = std::make_unique<MathSandbox>();
  verification_sandbox_ = std::make_unique<VerificationSandbox>();
  property_test_suite_ = std::make_unique<PropertyTestSuite>();
  knowledge_acq_ = std::make_unique<KnowledgeAcquisitionManager>(
      *model_, *memory_, observer_->experiments());
  error_analyst_ = std::make_unique<ErrorAnalyst>();
  curriculum_ = std::make_unique<Curriculum>(*model_);
  curriculum_->init_default_curriculum();
  sdk_explorer_ =
      std::make_unique<SDKExplorer>(*model_, observer_->experiments());
  pattern_miner_ = std::make_unique<PatternMiner>(*model_, *memory_);
  command_aliasing_ = std::make_unique<CommandAliasing>(*model_);
  correction_learning_ =
      std::make_unique<CorrectionLearning>(*model_, *memory_);
  goal_decomposer_ = std::make_unique<GoalDecomposer>(*model_, *memory_);
  ambiguity_handler_ = std::make_unique<AmbiguityHandler>(*model_, *memory_);
  integration_tester_ = std::make_unique<IntegrationTestRunner>();
  self_improver_ = std::make_unique<SelfImprover>(
      *model_, *memory_, *code_assembler_, *error_analyst_, *sandbox_);
  code_assembler_->set_improvement_callback(
      [this](const CodeSpec &spec, const std::string &generated_source) -> std::string {
        if (!self_improver_)
          return "";
        Observation empty_obs;
        return self_improver_->attempt_improvement(spec, generated_source,
                                                    empty_obs, "", "");
      });
  cross_language_transfer_ =
      std::make_unique<CrossLanguageTransfer>(*model_, *memory_, *sandbox_);
  if (cross_language_transfer_)
    cross_language_transfer_->batch_verify_defaults();
  hypothesis_verifier_ =
      std::make_unique<HypothesisVerifier>(*model_, *memory_, sandbox_.get());
  negative_knowledge_ = std::make_unique<NegativeKnowledge>(*model_);
  planner_->set_negative_knowledge(negative_knowledge_.get());
  decay_scheduler_ = std::make_unique<DecayScheduler>(*model_, &observer_->experiments());
  chain_learner_ = std::make_unique<ChainLearner>(*model_, memory_.get());
  counterfactual_ =
      std::make_unique<CounterfactualEngine>(*model_, observer_->experiments(), curriculum_.get());
  web_searcher_ = std::make_unique<WebSearcher>();
  deep_verifier_ = std::make_unique<DeepVerifier>(*sandbox_, model_.get());
  offline_mode_ = !has_internet();
  framework_learner_ =
      std::make_unique<FrameworkLearner>(*model_, web_searcher_.get(),
                                         sandbox_.get(), error_analyst_.get());
  seed_python_stdlib_knowledge();
  if (offline_mode_)
    spdlog::info("CognitiveEngine: OFFLINE mode — no web, local learning only");
  else
    spdlog::info("CognitiveEngine: ONLINE — web search enabled");
  observer_->on_command_confirmed = [this](const std::string &c) {
    planner_->mark_command_confirmed(c);
  };
  if (!language_->is_ready() && !ollama_model_.empty()) {
    language_->init("", "", ollama_model_);
  } else if (!language_->is_ready()) {
    language_->init(mp);
  }
  auto cmds = Planner::scan_path();
  planner_->set_known_commands(std::move(cmds));
  db_path_ = db;
  spdlog::info("CognitiveEngine: initialized (auto_mode={}, db='{}', "
               "threads={})",
               auto_mode_, db, thread_pool_->worker_count());
  spdlog::info("CognitiveEngine: ALL modules wired and active");
}

void CognitiveEngine::stop() {
  if (stopped_.exchange(true))
    return;
  running_ = false;
  if (model_ && !db_path_.empty())
    model_->save_to_db(db_path_);
  if (memory_)
    memory_->close();
  if (meta_graph_ && !db_path_.empty())
    meta_graph_->save_to_db(db_path_);
}

bool CognitiveEngine::has_internet() {
  int sock = socket(AF_INET, SOCK_STREAM, 0);
  if (sock < 0)
    return false;
  struct timeval tv{};
  tv.tv_sec = 2;
  setsockopt(sock, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
  setsockopt(sock, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));
  struct sockaddr_in addr{};
  addr.sin_family = AF_INET;
  addr.sin_port = htons(443);
  addr.sin_addr.s_addr = inet_addr("1.1.1.1");
  int result = connect(sock, (struct sockaddr *)&addr, sizeof(addr));
  close(sock);
  return result == 0;
}

void CognitiveEngine::run() {
  running_ = true;
  spdlog::info("CognitiveEngine: main loop started");

  if (tui_renderer_) {
    static int frame_count = 0;
    while (running_) {
      std::string line = tui_renderer_->poll_input();
      if (!line.empty()) {
        if (line == "exit" || line == "quit")
          break;
        if (line == "dump") {
          model_->dump();
          continue;
        }
        if (line == "v" || line == "verbose") {
          verbose_ = true;
          continue;
        }
        if (line == "q" || line == "quiet" || line == "clean") {
          verbose_ = false;
          continue;
        }
        process_user_request(line);
      }

      if (auto_mode_)
        run_autonomous_cycle();
      else
        std::this_thread::sleep_for(std::chrono::milliseconds(100));

      frame_count++;
      TuiDashboard dash;
      dash.commands_known = static_cast<int>(model_->get_commands().size());
      dash.experiments_pending = observer_->experiments().has_pending() ? 1 : 0;
      auto sdk_stats = sdk_explorer_->stats();
      dash.functions_discovered = sdk_stats.total_functions_discovered;
      dash.functions_learned = sdk_stats.functions_learned;
      dash.patterns_count = pattern_miner_->pattern_count();
      dash.chains_count = static_cast<int>(chain_learner_->chains().size());
      auto cs = curriculum_->get_stats();
      dash.skills_mastered = cs.mastered_skills;
      dash.skills_total = cs.total_skills;
      dash.graph_edges = meta_graph_->edge_count();
      auto cf_stats = counterfactual_->stats();
      dash.hypotheses_total = cf_stats.total_hypotheses;
      dash.cycles_run = frame_count;
      dash.model_name = ollama_model_.empty() ? "?" : ollama_model_;
      dash.thread_count =
          thread_pool_ ? static_cast<int>(thread_pool_->worker_count()) : 0;
      dash.recording = running_;
      tui_renderer_->update_dashboard(dash);
      tui_renderer_->render();
    }
    return;
  }

  std::cout << "\n"
            << "\x1b[1;36m╔══════════════════════════════════════════════╗\n"
            << "║   NEAIGON v0.1.0 — Causal Outcome Engine    ║\n"
            << "╠══════════════════════════════════════════════╣\n"
            << "║  \x1b[0m" << (ollama_model_.empty() ? "\x1b[33mNo LLM\x1b[0m" : ollama_model_)
            << std::string(ollama_model_.empty() ? 32 : 34 - ollama_model_.size(), ' ')
            << "\x1b[1;36m║\n"
            << "║  \x1b[0m" << thread_pool_->worker_count() << " threads"
            << std::string(29, ' ') << "\x1b[1;36m║\n"
            << "║  \x1b[32mAuto mode: ON\x1b[0m" << std::string(22, ' ') << "\x1b[1;36m║\n"
            << "║  \x1b[36mType 'help' for commands\x1b[0m" << std::string(14, ' ') << "\x1b[1;36m║\n"
            << "╚══════════════════════════════════════════════╝\x1b[0m\n"
            << std::endl;

  static int main_loop_counter = 0;
  while (running_) {
    fd_set rf;
    FD_ZERO(&rf);
    FD_SET(STDIN_FILENO, &rf);
    struct timeval tv;
    tv.tv_sec = 0;
    tv.tv_usec = 100000;
    if (select(STDIN_FILENO + 1, &rf, nullptr, nullptr, &tv) > 0 &&
        FD_ISSET(STDIN_FILENO, &rf)) {
      std::string line;
      std::getline(std::cin, line);
      if (!line.empty()) {
        if (line == "exit" || line == "quit")
          break;
        if (line == "dump") {
          model_->dump();
          continue;
        }
        if (line == "v" || line == "verbose") {
          verbose_ = true;
          std::cout << "\x1b[32mVerbose on\x1b[0m" << std::endl;
          continue;
        }
        if (line == "q" || line == "quiet" || line == "clean") {
          verbose_ = false;
          std::cout << "\x1b[33mQuiet on\x1b[0m" << std::endl;
          continue;
        }
        if (line == "curriculum" || line == "skills") {
          auto s = curriculum_->get_stats();
          std::cout << "\x1b[32m✓\x1b[0m Skills: " << s.mastered_skills << "/" << s.total_skills
                    << " mastered, level " << s.current_level << std::endl;
          continue;
        }
        if (line == "curriculum-targets" || line == "targets") {
          auto targets = curriculum_->suggest_exploration_targets(5);
          std::cout << "\x1b[36mℹ\x1b[0m Curriculum targets: ";
          for (size_t i = 0; i < targets.size(); ++i) {
            if (i > 0)
              std::cout << ", ";
            std::cout << targets[i];
          }
          std::cout << std::endl;
          continue;
        }
        if (line == "patterns" || line == "pattern-status") {
          std::cout << "\x1b[36mℹ\x1b[0m Patterns: " << pattern_miner_->pattern_count()
                    << ", Chains: " << chain_learner_->chains().size()
                    << std::endl;
          continue;
        }
        if (line == "aliases" || line == "alias-status") {
          std::cout << "\x1b[36mℹ\x1b[0m Aliases stored: "
                    << command_aliasing_->stats().stored_in_graph << std::endl;
          continue;
        }
        if (line == "sdk" || line == "sdk-status") {
          auto s = sdk_explorer_->stats();
          std::cout << "\x1b[36mℹ\x1b[0m SDK: " << s.total_functions_discovered
                    << " discovered, " << s.functions_learned << " learned"
                    << std::endl;
          continue;
        }
        if (line == "kam" || line == "kam-status") {
          auto s = knowledge_acq_->get_stats();
          std::cout << "\x1b[36mℹ\x1b[0m KAM: " << s.total_sources_processed << " sources, "
                    << s.total_claims_extracted << " claims" << std::endl;
          continue;
        }
        if (line == "counterfactual" || line == "cf") {
          auto s = counterfactual_->stats();
          std::cout << "\x1b[36mℹ\x1b[0m Hypotheses: " << s.total_hypotheses
                    << ", queued: " << s.queued_experiments << std::endl;
          continue;
        }
        if (line == "meta" || line == "meta-status") {
          std::cout << "\x1b[36mℹ\x1b[0m Meta: " << meta_graph_->edge_count() << " edges, "
                    << meta_graph_->gap_count() << " gaps" << std::endl;
          continue;
        }
        if (line.find("why ") == 0) {
          std::string q = line.substr(4);
          if (!q.empty())
            std::cout << "\x1b[36mℹ\x1b[0m " << verbalizer_->explain_why(q) << std::endl;
          continue;
        }
        if (line.find("why not ") == 0) {
          std::string q = line.substr(8);
          if (!q.empty())
            std::cout << "\x1b[36mℹ\x1b[0m " << verbalizer_->explain_why_not(q) << std::endl;
          else
            std::cout << "\x1b[33m⚠\x1b[0m Usage: why not <command>" << std::endl;
          continue;
        }
        if (line.find("cost ") == 0) {
          std::string q = line.substr(5);
          auto preds = model_->predict(q);
          double est_cost = 0.5;
          if (!preds.empty()) {
            auto &[_, edge] = preds[0];
            est_cost = 1.0 - edge.probability();
          }
          if (planner_->is_broken(q) || planner_->is_missing(q))
            est_cost = 999.0;
          if (negative_knowledge_ && negative_knowledge_->has_any_refuted(q))
            est_cost = std::max(est_cost, 10.0);
          std::cout << "\x1b[36mℹ\x1b[0m Estimated cost for '" << q << "': " << est_cost
                    << " execution units" << std::endl;
          continue;
        }
        if (line == "decay" || line == "decay-status") {
          auto s = decay_scheduler_->stats();
          double avg = decay_scheduler_->average_edge_confidence();
          std::cout << "\x1b[36mℹ\x1b[0m Decay: " << s.total_edges << " edges, "
                    << s.stale_marked
                    << " stale, avg conf: " << (int)(avg * 100) << "%"
                    << std::endl;
          continue;
        }
        if (line == "negative" || line == "nk") {
          auto s = negative_knowledge_->stats();
          std::cout << "\x1b[36mℹ\x1b[0m Negative: " << s.total_refuted << " refuted"
                    << " (syntax:" << s.syntax_errors
                    << " semantic:" << s.semantic_errors
                    << " timing:" << s.timing_errors << ")" << std::endl;
          continue;
        }
        if (line == "hypothesis" || line == "hv") {
          auto s = hypothesis_verifier_->stats();
          std::cout << "\x1b[36mℹ\x1b[0m Hypothesis: " << s.total_verified << " verified, "
                    << s.total_refuted << " refuted, " << s.total_errors
                    << " ers, rate: " << (int)(s.verification_rate * 100) << "%"
                    << std::endl;
          continue;
        }
        process_user_request(line);
      }
    }
    if (auto_mode_)
      run_autonomous_cycle();
    else
      std::this_thread::sleep_for(std::chrono::milliseconds(100));
  }
}

void CognitiveEngine::run_meta_cycle() {
  auto s = meta_graph_->suggest_meta_experiments(0.15);
  if (!s.empty())
    for (size_t i = 0; i < std::min(size_t(3), s.size()); ++i)
      spdlog::info("Meta [{}] {}", i, s[i].description);
  spdlog::info("Meta-cycle: {} edges, {} gaps", meta_graph_->edge_count(),
               meta_graph_->gap_count());
}

// ===================================================================
// Step 14: Pre-seed 200 Python stdlib facts into the causal graph
// ===================================================================
struct PyFact {
  const char *func_id;
  const char *label;
  const char *return_type;
  const char *relation;
  const char *mechanism;
};

void CognitiveEngine::seed_python_stdlib_knowledge() {
  static const PyFact facts[] = {
      // os (20)
      {"os.path.join", "os.path.join(paths)", "str", "returns",
       "Joins path components using os.sep and returns a str"},
      {"os.path.exists", "os.path.exists(path)", "bool", "returns",
       "Returns True if path exists, False otherwise"},
      {"os.path.isdir", "os.path.isdir(path)", "bool", "returns",
       "Returns True if path is an existing directory"},
      {"os.path.isfile", "os.path.isfile(path)", "bool", "returns",
       "Returns True if path is an existing regular file"},
      {"os.path.abspath", "os.path.abspath(path)", "str", "returns",
       "Returns an absolute normalized path version of path"},
      {"os.path.basename", "os.path.basename(path)", "str", "returns",
       "Returns the final component of a pathname"},
      {"os.path.dirname", "os.path.dirname(path)", "str", "returns",
       "Returns the directory portion of a pathname"},
      {"os.path.split", "os.path.split(path)", "tuple", "returns",
       "Splits path into (head, tail) where tail is last component"},
      {"os.path.splitext", "os.path.splitext(path)", "tuple", "returns",
       "Splits extension from path returning (root, ext)"},
      {"os.path.getsize", "os.path.getsize(path)", "int", "returns",
       "Returns size in bytes of path (raises OSError on failure)"},
      {"os.path.getmtime", "os.path.getmtime(path)", "float", "returns",
       "Returns time of last modification as Unix timestamp"},
      {"os.listdir", "os.listdir(path)", "list", "returns",
       "Returns list of entries in directory (excluding . and ..)"},
      {"os.mkdir", "os.mkdir(path, mode=0o777)", "None", "returns",
       "Creates a leaf directory; raises FileExistsError if exists"},
      {"os.makedirs", "os.makedirs(name, exist_ok=False)", "None", "returns",
       "Creates all intermediate-level directories needed"},
      {"os.remove", "os.remove(path)", "None", "returns",
       "Removes a file; raises FileNotFoundError or IsADirectoryError"},
      {"os.rename", "os.rename(src, dst)", "None", "returns",
       "Renames file or directory atomically"},
      {"os.getcwd", "os.getcwd()", "str", "returns",
       "Returns a str representing the current working directory"},
      {"os.chdir", "os.chdir(path)", "None", "returns",
       "Changes the current working directory to path"},
      {"os.environ", "os.environ", "dict", "returns",
       "Mapping object representing the process environment variables"},
      {"os.system", "os.system(command)", "int", "returns",
       "Executes command in a subshell returning the exit status"},

      // sys (15)
      {"sys.argv", "sys.argv", "list", "returns",
       "List of command-line arguments passed to Python script"},
      {"sys.exit", "sys.exit(status=None)", "None", "returns",
       "Exits from Python raising SystemExit with given status"},
      {"sys.stdin", "sys.stdin", "TextIOWrapper", "returns",
       "Standard input stream (file object)"},
      {"sys.stdout", "sys.stdout", "TextIOWrapper", "returns",
       "Standard output stream (file object)"},
      {"sys.stderr", "sys.stderr", "TextIOWrapper", "returns",
       "Standard error stream (file object)"},
      {"sys.path", "sys.path", "list", "returns",
       "List of strings specifying module import search path"},
      {"sys.modules", "sys.modules", "dict", "returns",
       "Dictionary mapping module names to loaded module objects"},
      {"sys.version", "sys.version", "str", "returns",
       "String containing Python version, build number, and compiler"},
      {"sys.version_info", "sys.version_info", "tuple", "returns",
       "Tuple containing version components (major, minor, micro, ...)"},
      {"sys.platform", "sys.platform", "str", "returns",
       "String identifying the OS platform (linux, win32, darwin)"},
      {"sys.executable", "sys.executable", "str", "returns",
       "Absolute path to the Python interpreter binary"},
      {"sys.maxsize", "sys.maxsize", "int", "returns",
       "Largest positive integer supported by platform Py_ssize_t"},
      {"sys.getrecursionlimit", "sys.getrecursionlimit()", "int", "returns",
       "Returns the current maximum recursion depth limit"},
      {"sys.setrecursionlimit", "sys.setrecursionlimit(limit)", "None",
       "returns", "Sets the maximum recursion depth to the given limit"},
      {"sys.getsizeof", "sys.getsizeof(object)", "int", "returns",
       "Returns size in bytes of a Python object in memory"},

      // json (15)
      {"json.loads", "json.loads(s)", "Any", "returns",
       "Parse a JSON string and return Python dict/list/str/int/float"},
      {"json.dumps", "json.dumps(obj)", "str", "returns",
       "Serialize obj to a JSON formatted str"},
      {"json.load", "json.load(fp)", "Any", "returns",
       "Deserialize fp (a file-like object) to a Python object"},
      {"json.dump", "json.dump(obj, fp)", "None", "returns",
       "Serialize obj as JSON to a file-like object fp"},
      {"json.JSONDecoder", "json.JSONDecoder()", "JSONDecoder", "returns",
       "Simple JSON decoder that turns JSON into Python objects"},
      {"json.JSONEncoder", "json.JSONEncoder()", "JSONEncoder", "returns",
       "Extensible JSON encoder supporting arbitrary objects"},
      {"json.JSONDecodeError", "json.JSONDecodeError()", "Exception",
       "returns", "Exception raised when JSON decoding fails"},
      {"json.dumps.indent", "json.dumps(obj, indent=2)", "str", "returns",
       "Pretty-print JSON with given indent level as str"},
      {"json.loads.parse_float", "json.loads(s, parse_float=Decimal)",
       "Any", "returns", "Use Decimal for float parsing if specified"},
      {"json.dumps.default", "json.dumps(obj, default=func)", "str", "returns",
       "Calls default(obj) for non-serializable objects"},
      {"json.dumps.sort_keys", "json.dumps(obj, sort_keys=True)", "str",
       "returns", "Sorts dictionary keys in the output JSON"},
      {"json.dumps.ensure_ascii", "json.dumps(obj, ensure_ascii=False)", "str",
       "returns", "Outputs non-ASCII characters directly instead of escaping"},
      {"json.loads.object_pairs_hook", "json.loads(s, object_pairs_hook=odict)",
       "Any", "returns", "Use ordered dict if object_pairs_hook is specified"},
      {"json.dumps.cls", "json.dumps(obj, cls=CustomEncoder)", "str", "returns",
       "Use a custom JSONEncoder subclass for serialization"},
      {"json.dump.iterable", "json.dump(obj, fp, cls=IterableEncoder)", "None",
       "returns", "Serialize iterables that don't fit in memory"},

      // pathlib (20)
      {"pathlib.Path", "pathlib.Path(*pathsegments)", "Path", "returns",
       "Create a Path object representing a filesystem path"},
      {"pathlib.Path.exists", "Path.exists()", "bool", "returns",
       "Return True if path points to an existing path or symlink"},
      {"pathlib.Path.is_dir", "Path.is_dir()", "bool", "returns",
       "Return True if path is an existing directory"},
      {"pathlib.Path.is_file", "Path.is_file()", "bool", "returns",
       "Return True if path is an existing regular file"},
      {"pathlib.Path.iterdir", "Path.iterdir()", "Generator", "returns",
       "Iterate over files in directory (no recursion)"},
      {"pathlib.Path.glob", "Path.glob(pattern)", "Generator", "returns",
       "Iterate over matching entries (no recursion, no dotfiles)"},
      {"pathlib.Path.rglob", "Path.rglob(pattern)", "Generator", "returns",
       "Recursively yield all matching files under path"},
      {"pathlib.Path.mkdir", "Path.mkdir(mode=0o777, parents=False)", "None",
       "returns", "Create a new directory at this given path"},
      {"pathlib.Path.rename", "Path.rename(target)", "Path", "returns",
       "Rename this file or directory to the target path"},
      {"pathlib.Path.unlink", "Path.unlink(missing_ok=False)", "None", "returns",
       "Remove this file or symbolic link"},
      {"pathlib.Path.read_text", "Path.read_text(encoding=None)", "str",
       "returns", "Return the decoded contents of the pointed-to file"},
      {"pathlib.Path.write_text", "Path.write_text(data, encoding=None)",
       "int", "returns", "Open file in text mode, write data, close it"},
      {"pathlib.Path.read_bytes", "Path.read_bytes()", "bytes", "returns",
       "Return the binary contents of the pointed-to file"},
      {"pathlib.Path.write_bytes", "Path.write_bytes(data)", "int", "returns",
       "Open file in bytes mode, write data, close it"},
      {"pathlib.Path.resolve", "Path.resolve(strict=False)", "Path", "returns",
       "Make the path absolute, resolving any symlinks"},
      {"pathlib.Path.absolute", "Path.absolute()", "Path", "returns",
       "Return an absolute version of this path without normalization"},
      {"pathlib.Path.cwd", "pathlib.Path.cwd()", "Path", "returns",
       "Return a new path pointing to the current working directory"},
      {"pathlib.Path.home", "pathlib.Path.home()", "Path", "returns",
       "Return a new path pointing to the user's home directory"},
      {"pathlib.Path.stat", "Path.stat()", "os.stat_result", "returns",
       "Return the result of the stat() system call on this path"},
      {"pathlib.Path.chmod", "Path.chmod(mode)", "None", "returns",
       "Change the file mode and permissions"},

      // collections (20)
      {"collections.namedtuple", "collections.namedtuple(typename, fieldnames)",
       "type", "returns", "Factory function for creating tuple subclasses"},
      {"collections.defaultdict", "collections.defaultdict(default_factory)",
       "defaultdict", "returns", "Dict subclass that calls factory for missing keys"},
      {"collections.Counter", "collections.Counter(iterable)", "Counter",
       "returns", "Dict subclass for counting hashable objects"},
      {"collections.deque", "collections.deque(iterable, maxlen=0)", "deque",
       "returns", "Double-ended queue with O(1) append/pop from both ends"},
      {"collections.OrderedDict", "collections.OrderedDict()", "OrderedDict",
       "returns", "Dict that remembers insertion order"},
      {"collections.ChainMap", "collections.ChainMap(*maps)", "ChainMap",
       "returns", "Combine multiple mappings into a single view"},
      {"defaultdict.list", "defaultdict(list)", "defaultdict", "returns",
       "Returns a defaultdict whose default is an empty list"},
      {"defaultdict.int", "defaultdict(int)", "defaultdict", "returns",
       "Returns a defaultdict whose default is 0 (int)"},
      {"defaultdict.set", "defaultdict(set)", "defaultdict", "returns",
       "Returns a defaultdict whose default is an empty set"},
      {"Counter.update", "Counter.update(iterable)", "None", "returns",
       "Add elements from iterable to the counter"},
      {"Counter.most_common", "Counter.most_common(n)", "list", "returns",
       "List of n most common elements and their counts"},
      {"deque.append", "deque.append(x)", "None", "returns",
       "Add x to the right side of the deque"},
      {"deque.appendleft", "deque.appendleft(x)", "None", "returns",
       "Add x to the left side of the deque"},
      {"deque.pop", "deque.pop()", "Any", "returns",
       "Remove and return the rightmost element"},
      {"deque.popleft", "deque.popleft()", "Any", "returns",
       "Remove and return the leftmost element"},
      {"OrderedDict.move_to_end", "OrderedDict.move_to_end(key, last=True)",
       "None", "returns", "Move an existing key to either end"},
      {"OrderedDict.popitem", "OrderedDict.popitem(last=True)", "tuple",
       "returns", "Remove and return (key, value) pair in LIFO order"},
      {"ChainMap.new_child", "ChainMap.new_child(m)", "ChainMap", "returns",
       "Return a new ChainMap with a new map at the front"},
      {"ChainMap.parents", "ChainMap.parents", "ChainMap", "returns",
       "Return a new ChainMap with all maps except the first"},
      {"Counter.subtract", "Counter.subtract(iterable)", "None", "returns",
       "Subtract elements from the counter"},

      // re (15)
      {"re.compile", "re.compile(pattern, flags=0)", "Pattern", "returns",
       "Compile a regex pattern into a regular expression object"},
      {"re.search", "re.search(pattern, string, flags=0)", "Match", "returns",
       "Scan through string looking for first location where pattern matches"},
      {"re.match", "re.match(pattern, string, flags=0)", "Match", "returns",
       "Match zero or more characters at the beginning of string"},
      {"re.findall", "re.findall(pattern, string, flags=0)", "list", "returns",
       "Return all non-overlapping matches of pattern in string"},
      {"re.finditer", "re.finditer(pattern, string, flags=0)", "iterator",
       "returns", "Return an iterator yielding match objects"},
      {"re.sub", "re.sub(pattern, repl, string, count=0)", "str", "returns",
       "Replace occurrences of pattern in string with repl"},
      {"re.subn", "re.subn(pattern, repl, string, count=0)", "tuple", "returns",
       "Same as sub but returns tuple (new_string, number_of_subs)"},
      {"re.split", "re.split(pattern, string, maxsplit=0)", "list", "returns",
       "Split string by occurrences of pattern"},
      {"re.escape", "re.escape(pattern)", "str", "returns",
       "Escape all special characters in pattern for literal matching"},
      {"re.purge", "re.purge()", "None", "returns",
       "Clear the regular expression cache"},
      {"re.fullmatch", "re.fullmatch(pattern, string, flags=0)", "Match",
       "returns", "Match pattern against all of string"},
      {"re.finditer.pos", "match.pos", "int", "returns",
       "Index in string where match started"},
      {"re.Match.group", "match.group([group1, ...])", "str", "returns",
       "Return one or more subgroups of the match"},
      {"re.Match.span", "match.span([group])", "tuple", "returns",
       "Return (start, end) indices of the match"},
      {"re.Match.start", "match.start([group])", "int", "returns",
       "Return start index of the match or a group"},

      // datetime (20)
      {"datetime.date", "datetime.date(year, month, day)", "date", "returns",
       "Construct a date object with the given year, month, and day"},
      {"datetime.time", "datetime.time(hour=0, minute=0, second=0)", "time",
       "returns", "Construct a time object with the given attributes"},
      {"datetime.datetime", "datetime.datetime(year, month, day, ...)", "datetime",
       "returns", "Combine date and time into a single object"},
      {"datetime.timedelta", "datetime.timedelta(days=0, seconds=0, ...)",
       "timedelta", "returns", "Duration expressing difference between dates"},
      {"date.today", "date.today()", "date", "returns",
       "Return the current local date"},
      {"datetime.now", "datetime.now(tz=None)", "datetime", "returns",
       "Return the current local date and time"},
      {"datetime.utcnow", "datetime.utcnow()", "datetime", "returns",
       "Return the current UTC date and time (deprecated in 3.12)"},
      {"datetime.strptime", "datetime.strptime(date_string, format)", "datetime",
       "returns", "Return a datetime corresponding to date_string"},
      {"datetime.strftime", "datetime.strftime(format)", "str", "returns",
       "Return a string representing the date/time in given format"},
      {"datetime.fromtimestamp", "datetime.fromtimestamp(timestamp)", "datetime",
       "returns", "Return local datetime corresponding to POSIX timestamp"},
      {"datetime.combine", "datetime.combine(date, time)", "datetime", "returns",
       "Return a new datetime from a date and a time object"},
      {"timedelta.days", "timedelta.days", "int", "returns",
       "Number of days in the duration (can be negative)"},
      {"timedelta.seconds", "timedelta.seconds", "int", "returns",
       "Number of seconds (0-86399) in the duration"},
      {"timedelta.total_seconds", "timedelta.total_seconds()", "float", "returns",
       "Total duration in seconds including days and microseconds"},
      {"date.year", "date.year", "int", "returns",
       "Between MINYEAR and MAXYEAR inclusive (1-9999)"},
      {"date.month", "date.month", "int", "returns",
       "Between 1 and 12 inclusive"},
      {"date.day", "date.day", "int", "returns",
       "Between 1 and the number of days in the given month"},
      {"datetime.hour", "datetime.hour", "int", "returns",
       "In range(24); 0 for date objects"},
      {"datetime.minute", "datetime.minute", "int", "returns",
       "In range(60)"},
      {"datetime.replace", "datetime.replace(year=self.year, ...)", "datetime",
       "returns", "Return a datetime with same attributes as given"},

      // math (20)
      {"math.sqrt", "math.sqrt(x)", "float", "returns",
       "Return the square root of x (x must be non-negative)"},
      {"math.pow", "math.pow(x, y)", "float", "returns",
       "Return x raised to the power y (always float)"},
      {"math.ceil", "math.ceil(x)", "int", "returns",
       "Return the ceiling of x as an Integral (smallest integer >= x)"},
      {"math.floor", "math.floor(x)", "int", "returns",
       "Return the floor of x as an Integral (largest integer <= x)"},
      {"math.factorial", "math.factorial(n)", "int", "returns",
       "Return n! (raises ValueError if n is negative or not integral)"},
      {"math.gcd", "math.gcd(a, b)", "int", "returns",
       "Greatest common divisor of a and b (non-negative)"},
      {"math.lcm", "math.lcm(*integers)", "int", "returns",
       "Least common multiple of the specified integers"},
      {"math.sin", "math.sin(x)", "float", "returns",
       "Sine of x radians (input in radians)"},
      {"math.cos", "math.cos(x)", "float", "returns",
       "Cosine of x radians"},
      {"math.tan", "math.tan(x)", "float", "returns",
       "Tangent of x radians"},
      {"math.log", "math.log(x, base=e)", "float", "returns",
       "Natural logarithm of x (or specified base)"},
      {"math.log10", "math.log10(x)", "float", "returns",
       "Base-10 logarithm of x"},
      {"math.exp", "math.exp(x)", "float", "returns",
       "Return e raised to the power x"},
      {"math.pi", "math.pi", "float", "returns",
       "The mathematical constant pi = 3.141592..."},
      {"math.e", "math.e", "float", "returns",
       "The mathematical constant e = 2.718281..."},
      {"math.inf", "math.inf", "float", "returns",
       "A floating-point positive infinity (IEEE 754)"},
      {"math.isnan", "math.isnan(x)", "bool", "returns",
       "Return True if x is NaN (not a number)"},
      {"math.isinf", "math.isinf(x)", "bool", "returns",
       "Return True if x is positive or negative infinity"},
      {"math.degrees", "math.degrees(x)", "float", "returns",
       "Convert angle x from radians to degrees"},
      {"math.radians", "math.radians(x)", "float", "returns",
       "Convert angle x from degrees to radians"},

      // itertools (15)
      {"itertools.count", "itertools.count(start=0, step=1)", "iterator",
       "returns", "Return evenly spaced values starting from start"},
      {"itertools.cycle", "itertools.cycle(iterable)", "iterator", "returns",
       "Return elements from the iterable saving copies of each"},
      {"itertools.repeat", "itertools.repeat(object, times=None)", "iterator",
       "returns", "Return object over and over again (optionally limited)"},
      {"itertools.chain", "itertools.chain(*iterables)", "iterator", "returns",
       "Return a chain object that yields from each iterable sequentially"},
      {"itertools.islice", "itertools.islice(iterable, start, stop, step)",
       "iterator", "returns", "Return an iterator through a sliced range"},
      {"itertools.tee", "itertools.tee(iterable, n=2)", "tuple", "returns",
       "Return n independent iterators from a single iterable"},
      {"itertools.zip_longest", "itertools.zip_longest(*iterables, fillvalue)",
       "iterator", "returns", "Aggregate elements from each iterable, filling"},
      {"itertools.permutations", "itertools.permutations(iterable, r=None)",
       "iterator", "returns", "Return successive r-length permutations"},
      {"itertools.combinations", "itertools.combinations(iterable, r)",
       "iterator", "returns", "Return successive r-length combinations (no repeat)"},
      {"itertools.product", "itertools.product(*iterables, repeat=1)", "iterator",
       "returns", "Cartesian product of input iterables"},
      {"itertools.groupby", "itertools.groupby(iterable, key=None)", "iterator",
       "returns", "Make an iterator that returns consecutive keys and groups"},
      {"itertools.accumulate", "itertools.accumulate(iterable, func=add)",
       "iterator", "returns", "Make an iterator that returns accumulated sums"},
      {"itertools.filterfalse", "itertools.filterfalse(predicate, iterable)",
       "iterator", "returns", "Filter elements returning only those where pred is false"},
      {"itertools.starmap", "itertools.starmap(function, iterable)", "iterator",
       "returns", "Map function using argument tuples from iterable"},
      {"itertools.combinations_with_replacement", "itertools.combinations_with_replacement(iterable, r)",
       "iterator", "returns", "Return successive r-length combinations including self"},

      // functools (15)
      {"functools.lru_cache", "functools.lru_cache(maxsize=128)", "wrapper",
       "returns", "Decorator to wrap a function with a memoizing callable"},
      {"functools.partial", "functools.partial(func, /, *args, **keywords)",
       "partial", "returns", "Return a new partial object which behaves like func"},
      {"functools.reduce", "functools.reduce(function, iterable, initializer)",
       "Any", "returns", "Apply function cumulatively to items of iterable"},
      {"functools.cmp_to_key", "functools.cmp_to_key(cmp)", "key", "returns",
       "Convert a comparison function to a key function"},
      {"functools.total_ordering", "functools.total_ordering", "decorator",
       "returns", "Class decorator filling missing ordering methods"},
      {"functools.cache", "functools.cache(user_function)", "wrapper",
       "returns", "Simple unbounded cache (Python 3.9+)"},
      {"functools.wraps", "functools.wraps(wrapped, assigned=WRAPPER_ASSIGNMENTS)",
       "wrapper", "returns", "Update a wrapper function to look like wrapped"},
      {"functools.partialmethod", "functools.partialmethod(func, *args, **kw)",
       "partialmethod", "returns", "Return a partialmethod descriptor"},
      {"functools.singledispatch", "functools.singledispatch(func)", "wrapper",
       "returns", "Transform a function into single-dispatch generic function"},
      {"functools.singledispatchmethod", "functools.singledispatchmethod(func)",
       "wrapper", "returns", "Single dispatch for methods (Python 3.8+)"},
      {"lru_cache.maxsize", "lru_cache(maxsize=None)", "wrapper", "returns",
       "Unbounded cache when maxsize is None"},
      {"lru_cache.bounded", "lru_cache(maxsize=128)", "wrapper", "returns",
       "Bounded LRU cache that evicts oldest entries"},
      {"partial.positional", "partial(func, *args)", "partial", "returns",
       "Bind positional arguments to func producing a new callable"},
      {"partial.keyword", "partial(func, **kwargs)", "partial", "returns",
       "Bind keyword arguments to func producing a new callable"},
      {"reduce.lambda", "reduce(lambda a, b: a+b, [1,2,3])", "Any", "returns",
       "Apply two-argument lambda cumulatively to sequence items"},

      // typing (25)
      {"typing.List", "typing.List[T]", "type", "returns",
       "Generic type alias for list with element type T"},
      {"typing.Dict", "typing.Dict[K, V]", "type", "returns",
       "Generic type alias for dict with key type K and value type V"},
      {"typing.Set", "typing.Set[T]", "type", "returns",
       "Generic type alias for set with element type T"},
      {"typing.Tuple", "typing.Tuple[T1, T2, ...]", "type", "returns",
       "Generic type alias for tuple with specified element types"},
      {"typing.Optional", "typing.Optional[T]", "type", "returns",
       "Shorthand for Union[T, None] indicating optional value"},
      {"typing.Union", "typing.Union[T1, T2, ...]", "type", "returns",
       "Type formed by combining multiple types with bitwise OR"},
      {"typing.Callable", "typing.Callable[[ArgTypes], ReturnType]", "type",
       "returns", "Type for callable objects with specified signature"},
      {"typing.Iterator", "typing.Iterator[T]", "type", "returns",
       "Generic type for iterator objects yielding T"},
      {"typing.Iterable", "typing.Iterable[T]", "type", "returns",
       "Generic type for objects that can be iterated over"},
      {"typing.Any", "typing.Any", "type", "returns",
       "Special type indicating any type is acceptable"},
      {"typing.TypeVar", "typing.TypeVar(name, *constraints)", "TypeVar",
       "returns", "Create a generic type variable for use in generics"},
      {"typing.Generic", "typing.Generic[T]", "type", "returns",
       "Abstract base class for generic types"},
      {"typing.Protocol", "typing.Protocol", "type", "returns",
       "Base class for structural subtyping (runtime checkable)"},
      {"typing.TypedDict", "typing.TypedDict(name, fields)", "type", "returns",
       "Type hint for dictionaries with specific required/optional keys"},
      {"typing.NamedTuple", "typing.NamedTuple(name, fields)", "type", "returns",
       "Factory function for creating named tuple types"},
      {"typing.Final", "typing.Final[T]", "type", "returns",
       "Type qualifier indicating the variable should not be reassigned"},
      {"typing.Literal", "typing.Literal[val1, val2]", "type", "returns",
       "Type hint for literal values (specific string/int/bool/etc)"},
      {"typing.Annotated", "typing.Annotated[T, *metadata]", "type", "returns",
       "Type hint with extra metadata for tools and frameworks"},
      {"typing.get_args", "typing.get_args(typ)", "tuple", "returns",
       "Get type arguments of a generic alias (e.g. get_args(List[int]))"},
      {"typing.get_origin", "typing.get_origin(typ)", "Any", "returns",
       "Get unsubscripted version of a generic alias"},
      {"List.int", "List[int]", "type", "returns",
       "Type hint for a list of integers"},
      {"Dict.str.int", "Dict[str, int]", "type", "returns",
       "Type hint for a dict mapping str keys to int values"},
      {"Optional.str", "Optional[str]", "type", "returns",
       "Type hint for an optional string value"},
      {"Union.int.str", "Union[int, str]", "type", "returns",
       "Type hint for a value that is either int or str"},
      {"Callable.int.str", "Callable[[int], str]", "type", "returns",
       "Type hint for a callable taking int and returning str"},
  };

  static constexpr size_t fact_count = sizeof(facts) / sizeof(facts[0]);

  for (const auto &fact : facts) {
    std::string func_node = "py:" + std::string(fact.func_id);
    std::string return_node = func_node + ":return:" + fact.return_type;

    if (!model_->has_node(func_node)) {
      model_->add_node(func_node, NodeType::ABSTRACT, fact.label, true, false);
    }
    if (!model_->has_node(return_node)) {
      model_->add_node(return_node, NodeType::ABSTRACT, fact.return_type, true,
                       false);
    }

    model_->add_edge(func_node, return_node, fact.relation,
                     ProvenanceType::SANDBOX);
    auto *edge = model_->get_edge(func_node, return_node);
    if (edge) {
      edge->promote(ProvenanceType::SANDBOX);
      edge->mechanism = fact.mechanism;
    }
  }

  spdlog::info("CognitiveEngine: seeded {} Python stdlib facts", fact_count);
}

} // namespace neaigon