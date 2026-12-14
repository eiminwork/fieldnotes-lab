#!/usr/bin/env python3
"""
neaigon LLM Bridge — connects the C++ engine to ollama.
Called as a subprocess by LanguageInterface.

Usage:
    python3 llm_bridge.py "prompt" [--model MODEL] [--max-tokens N] [--temp F]

Output: JSON to stdout
"""
import json
import sys
import urllib.request
import urllib.error
import os

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
DEFAULT_MODEL = "llama3.2:3b"


def query_ollama(prompt: str, model: str = DEFAULT_MODEL, max_tokens: int = 128, temp: float = 0.0) -> str:
    """Send prompt to ollama and return the response text."""
    payload = json.dumps({
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens,
            "temperature": temp,
        }
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{OLLAMA_HOST}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("response", "").strip()
    except urllib.error.HTTPError as e:
        return json.dumps({"error": f"HTTP {e.code}: {e.read().decode()}"})
    except urllib.error.URLError as e:
        return json.dumps({"error": f"Connection failed: {e.reason}"})
    except Exception as e:
        return json.dumps({"error": str(e)})


def main():
    model = DEFAULT_MODEL
    max_tokens = 128
    temp = 0.0
    prompt = ""

    # Parse args
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        arg = args[i]
        if arg == "--file" and i + 1 < len(args):
            filepath = args[i + 1]
            try:
                with open(filepath, 'r') as f:
                    prompt = f.read()
            except Exception as e:
                print(json.dumps({"error": f"Failed to read prompt file: {e}", "response": ""}))
                sys.exit(1)
            i += 2
        elif arg == "--model" and i + 1 < len(args):
            model = args[i + 1]
            i += 2
        elif arg == "--max-tokens" and i + 1 < len(args):
            max_tokens = int(args[i + 1])
            i += 2
        elif arg == "--temp" and i + 1 < len(args):
            temp = float(args[i + 1])
            i += 2
        else:
            # Backward compatibility: first positional arg is the prompt
            if not prompt:
                prompt = arg
            i += 1

    if not prompt:
        print(json.dumps({"error": "No prompt provided", "response": ""}))
        sys.exit(1)

    response = query_ollama(prompt, model, max_tokens, temp)
    result = {
        "response": response,
        "model": model,
        "success": not response.startswith("{\"error"),
    }
    if response.startswith("{\"error"):
        try:
            result = json.loads(response)
            result["success"] = False
        except json.JSONDecodeError:
            pass

    print(json.dumps(result))


if __name__ == "__main__":
    main()