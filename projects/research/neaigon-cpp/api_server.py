#!/usr/bin/env python3
"""
neaigon REST API Server v7 — FIXED LLM BRIDGE.
Uses the C++ engine for REAL command execution + graph storage,
BUT bypasses its broken ollama subprocess bridge.
Python calls ollama directly for:
  1. Natural language → structured intent parsing
  2. Engine output → human-readable explanation

Web UI gets Server-Sent Events (SSE) for step-by-step pipeline visibility.

Usage: python3 api_server.py [port]
"""
import asyncio
import http.server
import json
import os
import select
import sqlite3
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from datetime import datetime

# ============================================================
# Configuration
# ============================================================
OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
OLLAMA_MODEL = os.environ.get("OLLAMA_MODEL", "llama3.2:3b")
NEAGON_DIR = os.path.dirname(os.path.abspath(__file__))
NEAGON_BINARY = os.path.join(NEAGON_DIR, "build", "neaigon")
DB_PATH = os.path.join(NEAGON_DIR, "build", "neaigon.db")
HTML_PATH = os.path.join(NEAGON_DIR, "web_ui", "index.html")

engine_process = None
engine_lock = threading.Lock()

# SSE: subscribers get pipeline updates
sse_subscribers = []
sse_lock = threading.Lock()


def sse_broadcast(event_type, data):
    """Send an SSE message to all connected clients."""
    msg = f"event: {event_type}\ndata: {json.dumps(data)}\n\n"
    with sse_lock:
        for q in sse_subscribers[:]:
            try:
                q.put_nowait(msg)
            except:
                sse_subscribers.remove(q)


# ============================================================
# DIRECT OLLAMA CALL — bypasses C++ engine's broken bridge
# ============================================================
def call_ollama(prompt: str, max_tokens: int = 200, temp: float = 0.2,
                timeout: int = 30) -> str:
    """Call ollama directly from Python. No fork/exec subprocess."""
    payload = json.dumps({
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens,
            "temperature": temp
        }
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{OLLAMA_HOST}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8")).get("response", "").strip()
    except Exception as e:
        return f"(ollama error: {e})"


def parse_with_ollama(user_text: str) -> dict:
    """Use ollama to parse natural language into a structured command."""
    prompt = (
        f"Extract the command and arguments from this request. "
        f"Output ONLY valid JSON with no extra text.\n"
        f"Request: \"{user_text}\"\n"
        f"JSON: {{\"tool\": \"command_name\", \"args\": [\"arg1\", \"arg2\"]}}"
    )
    raw = call_ollama(prompt, max_tokens=80, temp=0.0, timeout=15)
    # Try to parse JSON
    try:
        start = raw.find('{')
        end = raw.rfind('}')
        if start >= 0 and end > start:
            return json.loads(raw[start:end+1])
    except:
        pass
    # Fallback heuristic
    return {"tool": user_text.split()[0] if user_text.split() else "help",
            "args": user_text.split()[1:] if len(user_text.split()) > 1 else []}


def explain_with_ollama(tool: str, args: list, exit_code: int,
                        stdout: str, stderr: str, graph: dict) -> str:
    """Generate a human-readable explanation of what the engine did."""
    node_count = len(graph.get("nodes", []))
    edge_count = len(graph.get("edges", []))

    prompt = (
        f"The neaigon causal engine executed: {tool} {' '.join(args)}\n"
        f"Exit code: {exit_code}\n"
        f"Output: {(stdout or '(empty)')[:400]}\n"
        f"Error: {(stderr or '(none)')[:200]}\n"
        f"Causal graph now has {node_count} nodes and {edge_count} edges.\n\n"
        f"In 1-2 sentences, explain what happened and what was learned:"
    )
    return call_ollama(prompt, max_tokens=120, temp=0.2, timeout=20)


# ============================================================
# C++ Engine Management
# ============================================================
def start_engine():
    """Start the real C++ neaigon engine (without its broken auto-ollama)."""
    global engine_process
    with engine_lock:
        if engine_process and engine_process.poll() is None:
            return True

        try:
            engine_process = subprocess.Popen(
                [NEAGON_BINARY, '--no-auto'],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                cwd=os.path.join(NEAGON_DIR, "build"),
                text=True,
                bufsize=0,
            )
            time.sleep(0.5)
            while True:
                r, _, _ = select.select([engine_process.stdout], [], [], 0.1)
                if not r:
                    break
                engine_process.stdout.readline()
            print(f"  ✅ C++ Engine started (PID {engine_process.pid})")
            return True
        except FileNotFoundError:
            print(f"  ⚠️  C++ engine not found at {NEAGON_BINARY}")
            return False
        except Exception as e:
            print(f"  ⚠️  Engine start failed: {e}")
            return False


def send_command(command: str, timeout: int = 30) -> dict:
    """Send a simple command to the C++ engine (no ollama from C++ side)."""
    global engine_process
    with engine_lock:
        if engine_process is None or engine_process.poll() is not None:
            if not start_engine():
                return {"error": "Engine not available", "success": False}

        try:
            engine_process.stdin.write(command + "\n")
            engine_process.stdin.flush()

            stdout_lines = []
            stderr_lines = []
            deadline = time.time() + timeout

            while time.time() < deadline:
                r, _, _ = select.select(
                    [engine_process.stdout, engine_process.stderr], [], [], 0.5
                )
                if not r:
                    if engine_process.poll() is not None:
                        break
                    continue

                for fd in r:
                    line = fd.readline()
                    if fd == engine_process.stdout:
                        stdout_lines.append(line)
                    else:
                        stderr_lines.append(line)
                    if time.time() > deadline - 2:
                        break

            stdout = "".join(stdout_lines).strip()
            stderr = "".join(stderr_lines).strip()
            exit_code = engine_process.poll() if engine_process else -1
            if exit_code is None:
                exit_code = 0

            return {
                "stdout": stdout,
                "stderr": stderr,
                "exit_code": exit_code,
                "success": exit_code == 0 or bool(stdout),
            }
        except Exception as e:
            return {"error": str(e), "success": False}


def stop_engine():
    global engine_process
    with engine_lock:
        if engine_process and engine_process.poll() is None:
            try:
                engine_process.stdin.write("exit\n")
                engine_process.stdin.flush()
                engine_process.wait(timeout=5)
                print("  💾 Engine saved state and exited.")
            except:
                engine_process.kill()
            engine_process = None


# ============================================================
# SQLite Graph Reader — builds virtual graph from episodes
# ============================================================
def build_graph_from_episodes(episodes_data):
    """Build a virtual causal graph from episode data (no causal_graph table needed)."""
    nodes = []
    edges = []
    seen_commands = {}
    seen_flags = {}

    for ep in episodes_data:
        intent = ep.get("intent", {})
        obs = ep.get("observation", {})
        tool = intent.get("tool", "")
        raw = intent.get("raw_text", "")

        # Extract command from raw text
        if not tool:
            words = raw.lower().split()
            skip_words = {"what", "is", "how", "to", "do", "i", "does",
                          "explain", "tell", "me", "why", "a", "the", "an"}
            for w in words:
                if w not in skip_words and len(w) > 1:
                    tool = w
                    break

        if tool and tool not in seen_commands:
            seen_commands[tool] = len(nodes)
            nodes.append({
                "id": tool,
                "type": "COMMAND",
                "label": f"Command: {tool}",
                "verified": obs.get("exit_code", -1) == 0
            })

        # Extract flags from stdout
        stdout = obs.get("stdout", "")
        if tool and stdout:
            for line in stdout.split('\n'):
                line = line.strip()
                if line.startswith('  -') or line.startswith('\t-'):
                    parts = line.split()
                    if parts:
                        flag = parts[0].strip(',')
                        if flag not in seen_flags:
                            seen_flags[flag] = len(nodes)
                            nodes.append({
                                "id": flag,
                                "type": "DOCUMENTATION",
                                "label": f"{flag} for {tool}"
                            })
                            if tool in seen_commands:
                                edges.append({
                                    "from": tool,
                                    "to": flag,
                                    "relation": "has_option",
                                    "alpha": 2,
                                    "beta": 1
                                })

    return {"nodes": nodes, "edges": edges}


def read_graph_from_db():
    """Read causal graph from DB, or build from episodes if no native graph table."""
    if not os.path.exists(DB_PATH):
        return {"nodes": [], "edges": []}

    # Try native causal_graph table first
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.execute(
            "SELECT graph_json FROM causal_graph WHERE id = 1"
        )
        row = cursor.fetchone()
        if row and row["graph_json"]:
            state = json.loads(row["graph_json"])
            conn.close()
            return state
        conn.close()
    except Exception:
        pass

    # Try graph_state table
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.execute(
            "SELECT state_json FROM graph_state ORDER BY saved_at DESC LIMIT 1"
        )
        row = cursor.fetchone()
        if row and row["state_json"]:
            state = json.loads(row["state_json"])
            nodes = state.get("nodes", [])
            edges = state.get("edges", [])
            conn.close()
            return {"nodes": nodes, "edges": edges}
        conn.close()
    except Exception:
        pass

    # Build from episodes
    episodes = read_episodes_from_db(500)
    return build_graph_from_episodes(episodes)


def read_episodes_from_db(limit: int = 50):
    """Read episodes matching the actual DB schema."""
    if not os.path.exists(DB_PATH):
        return []
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.execute(
            "SELECT id, timestamp, intent_json, action_json, observation_json, "
            "context_json, learning_delta "
            "FROM episodes ORDER BY id DESC LIMIT ?", (limit,)
        )
        episodes = []
        for row in cursor.fetchall():
            ep = dict(row)
            try:
                ep["intent"] = json.loads(ep.pop("intent_json", "{}"))
            except (json.JSONDecodeError, KeyError):
                ep["intent"] = {}
            try:
                ep["observation"] = json.loads(ep.pop("observation_json", "{}"))
            except (json.JSONDecodeError, KeyError):
                ep["observation"] = {}
            episodes.append(ep)
        conn.close()
        return episodes
    except Exception as e:
        print(f"  ⚠️  Episodes read error: {e}")
        return []


def read_stats_from_db():
    """Read learning statistics from the DB."""
    stats = {"graph_nodes": 0, "graph_edges": 0, "total_episodes": 0}
    if not os.path.exists(DB_PATH):
        return stats
    try:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        cursor = conn.execute("SELECT COUNT(*) as c FROM episodes")
        row = cursor.fetchone()
        if row:
            stats["total_episodes"] = row["c"]
        conn.close()
    except Exception:
        pass

    # Build graph to count nodes/edges
    graph = read_graph_from_db()
    stats["graph_nodes"] = len(graph.get("nodes", []))
    stats["graph_edges"] = len(graph.get("edges", []))

    return stats


# ============================================================
# Discovery commands for autonomous learning
# ============================================================
DISCOVERY_COMMANDS = [
    'ls --help', 'cat --help', 'grep --help', 'find --help', 'pwd --help',
    'head --help', 'tail --help', 'sort --help', 'wc --help', 'du --help',
    'df --help', 'date --help', 'echo --help', 'whoami --help', 'uname --help',
    'id --help', 'which --help', 'env --help', 'ps --help',
    'mkdir --help', 'rmdir --help', 'touch --help', 'chmod --help',
    'cp --help', 'mv --help', 'rm --help', 'ln --help',
    'tar --help', 'gzip --help', 'gunzip --help',
    'python3 --help', 'node --help', 'npm --help', 'git --help',
    'curl --help', 'wget --help', 'scp --help', 'ssh --help',
    'diff --help', 'comm --help', 'cmp --help',
    'tee --help', 'xargs --help', 'tr --help', 'cut --help', 'paste --help',
    'jq --help', 'docker --help',
]


async def handle_autonomous_cycle(query_handler):
    """Run one autonomous learning cycle with full pipeline visibility."""
    if not DISCOVERY_COMMANDS:
        sse_broadcast("pipeline", {
            "step": "idle",
            "message": "All commands discovered. Graph is complete."
        })
        return

    cmd = DISCOVERY_COMMANDS.pop(0)
    sse_broadcast("pipeline", {
        "step": "parsing",
        "message": f"Autonomous mode: selected command '{cmd}' for discovery"
    })
    await asyncio.sleep(0.3)

    # Run it through the full pipeline
    await query_handler(f"what is {cmd}", autonomous=True)


# ============================================================
# HTTP Handler
# ============================================================
class NeaigonAPIHandler(http.server.BaseHTTPRequestHandler):

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        if path == "/":
            self.serve_file(HTML_PATH, "text/html")
        elif path == "/api/graph":
            graph = read_graph_from_db()
            self.send_json(graph)
        elif path == "/api/episodes":
            limit = min(int(qs.get("limit", [50])[0]), 200)
            episodes = read_episodes_from_db(limit)
            self.send_json({"episodes": episodes, "count": len(episodes)})
        elif path == "/api/stats":
            stats = read_stats_from_db()
            stats["engine_running"] = (engine_process is not None and
                                       engine_process.poll() is None)
            stats["llm_model"] = OLLAMA_MODEL
            stats["llm_available"] = True
            stats["discovery_queue"] = len(DISCOVERY_COMMANDS)
            self.send_json(stats)
        elif path == "/api/events":
            self.handle_sse()
        else:
            self.send_json({"error": f"Not found: {path}"}, 404)

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length) if content_length > 0 else b"{}"
        data = json.loads(body) if body else {}

        if path == "/api/query":
            self.handle_query(data)
        elif path == "/api/autonomous":
            self.send_json({"status": "started",
                            "message": "Autonomous learning cycle initiated"})
            t = threading.Thread(target=lambda: asyncio.run(
                handle_autonomous_cycle(self.process_query)
            ), daemon=True)
            t.start()
        elif path == "/api/discover":
            self.send_json({"commands": DISCOVERY_COMMANDS.copy(),
                            "remaining": len(DISCOVERY_COMMANDS)})
        else:
            self.send_json({"error": f"Not found: {path}"}, 404)

    def send_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(json.dumps(data).encode())

    def serve_file(self, filepath, content_type):
        try:
            with open(filepath, "rb") as f:
                content = f.read()
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(content)
        except FileNotFoundError:
            self.send_json({"error": f"File not found: {filepath}"}, 404)

    def handle_sse(self):
        """Server-Sent Events endpoint for real-time pipeline updates."""
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "keep-alive")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()

        import queue
        q = queue.Queue()
        with sse_lock:
            sse_subscribers.append(q)

        try:
            self.wfile.write(
                f"event: connected\ndata: {json.dumps({'status': 'ok'})}\n\n".encode()
            )
            self.wfile.flush()

            while True:
                try:
                    msg = q.get(timeout=15)
                    self.wfile.write(msg.encode())
                    self.wfile.flush()
                except queue.Empty:
                    self.wfile.write(":keepalive\n\n".encode())
                    self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            with sse_lock:
                if q in sse_subscribers:
                    sse_subscribers.remove(q)

    async def process_query(self, text: str, autonomous: bool = False):
        """Process a query through the full pipeline with SSE updates."""
        start = time.time()

        # Step 1: Parse with ollama
        sse_broadcast("pipeline", {
            "step": "parsing",
            "message": f"→ Parsing: \"{text[:80]}...\" using {OLLAMA_MODEL}",
            "timestamp": datetime.now().isoformat()
        })
        parsed = parse_with_ollama(text)
        tool = parsed.get("tool", text.split()[0] if text.split() else "help")
        args = parsed.get("args", [])
        sse_broadcast("pipeline", {
            "step": "parsed",
            "message": f"✓ Parsed: tool='{tool}', args={args}",
            "tool": tool,
            "args": args,
            "timestamp": datetime.now().isoformat()
        })

        # Step 2: Execute via C++ engine
        sse_broadcast("pipeline", {
            "step": "executing",
            "message": f"→ Executing: {tool} {' '.join(args)} in C++ sandbox",
            "tool": tool,
            "args": args,
            "timestamp": datetime.now().isoformat()
        })
        engine_result = send_command(text, timeout=25)
        engine_text = (engine_result.get("stdout") or
                       engine_result.get("stderr") or
                       "(no output)")
        exit_code = engine_result.get("exit_code", -1)
        sse_broadcast("pipeline", {
            "step": "executed",
            "message": f"✓ Executed: exit code {exit_code}, {len(engine_text)} bytes output",
            "exit_code": exit_code,
            "output_size": len(engine_text),
            "timestamp": datetime.now().isoformat()
        })

        # Step 3: Read updated graph
        sse_broadcast("pipeline", {
            "step": "observing",
            "message": "→ Reading causal graph from SQLite database...",
            "timestamp": datetime.now().isoformat()
        })
        graph = read_graph_from_db()
        nodes_before = len(graph.get("nodes", []))
        edges_before = len(graph.get("edges", []))
        sse_broadcast("pipeline", {
            "step": "observed",
            "message": f"✓ Graph: {nodes_before} nodes, {edges_before} edges",
            "nodes": nodes_before,
            "edges": edges_before,
            "timestamp": datetime.now().isoformat()
        })

        # Step 4: Explain with ollama
        sse_broadcast("pipeline", {
            "step": "verbalizing",
            "message": f"→ Generating explanation with {OLLAMA_MODEL}...",
            "timestamp": datetime.now().isoformat()
        })
        explanation = explain_with_ollama(
            tool, args, exit_code,
            engine_result.get("stdout", ""),
            engine_result.get("stderr", ""),
            graph
        )
        sse_broadcast("pipeline", {
            "step": "verbalized",
            "message": f"✓ Explanation generated ({len(explanation)} chars)",
            "timestamp": datetime.now().isoformat()
        })

        elapsed = time.time() - start

        result = {
            "query": text,
            "response": explanation,
            "engine_output": engine_text[:500],
            "tool": tool,
            "args": args,
            "exit_code": exit_code,
            "graph_nodes": nodes_before,
            "graph_edges": edges_before,
            "timestamp": datetime.now().isoformat(),
            "elapsed_seconds": round(elapsed, 2),
            "autonomous": autonomous,
        }

        sse_broadcast("pipeline", {
            "step": "complete",
            "message": f"✅ Pipeline complete in {elapsed:.1f}s — graph now has "
                       f"{nodes_before + edges_before} total items",
            "elapsed": round(elapsed, 2),
            "nodes": nodes_before,
            "edges": edges_before,
            "timestamp": datetime.now().isoformat()
        })
        sse_broadcast("query_result", result)

        return result

    def handle_query(self, data):
        """Handle a query POST request using asyncio background processing."""
        text = data.get("query", "").strip()
        if not text:
            self.send_json({"error": "Missing 'query'"}, 400)
            return

        self.send_json({
            "status": "processing",
            "query": text,
            "message": "Query is being processed. Watch /api/events for pipeline updates."
        })

        t = threading.Thread(target=lambda: asyncio.run(
            self.process_query(text)
        ), daemon=True)
        t.start()

    def log_message(self, format, *args):
        pass  # Suppress HTTP log


# ============================================================
# Main
# ============================================================
def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080

    engine_ok = start_engine()

    server = http.server.HTTPServer(("0.0.0.0", port), NeaigonAPIHandler)
    print(f"\n{'='*62}")
    print(f"  ⟁ neaigon v7.0 — FIXED LLM BRIDGE")
    print(f"  {'='*62}")
    print(f"  🌐  http://localhost:{port}")
    if engine_ok:
        print(f"  ✅ C++ Engine: RUNNING (PID {engine_process.pid})")
    else:
        print(f"  ⚠️  C++ Engine: NOT FOUND — rebuild")
    print(f"  🧠  LLM: {OLLAMA_MODEL} (called DIRECTLY from Python)")
    print(f"  💾  Graph DB: {DB_PATH}")
    print(f"  📡  SSE: /api/events — real-time pipeline visibility")
    print(f"{'='*62}")
    print(f"  Pipeline: Query → Python ollama parse → C++ execute")
    print(f"           → SQLite graph read → Python ollama explain")
    print(f"{'='*62}")
    print(f"  Press Ctrl+C to stop\n")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n💾 Stopping engine...")
        stop_engine()
        print("👋 Bye!")


if __name__ == "__main__":
    main()