#!/usr/bin/env python3
"""
neaigon Web Claim Extractor — batch LLM parser for web documentation.

Reads raw HTML/Markdown from stdin or a file, uses a local Ollama model
to extract ALL API claims (functions, methods, classes, parameters, return types,
deprecation notices, examples) as structured JSON. The LLM acts purely as a
parser/translator — it does not generate claims from its own knowledge, it only
extracts what is present in the provided text.

Usage:
    python3 web_claim_extractor.py [--file PATH] [--model MODEL] [--language LANG]

Input:  raw text (HTML or Markdown) via stdin or --file
Output: JSON array of claims to stdout

Each claim:
{
  "subject":   "str.split" or "asyncio.gather" or "java.util.ArrayList",
  "predicate": "splits a string by the given separator",
  "action":    "split" or "gather" or "add",
  "object":    "string" or "coroutines" or "element",
  "parameters": ["sep", "maxsplit"],
  "returns":   "list of strings" or "Future" or "boolean",
  "deprecated": false,
  "deprecated_since": "",
  "replacement": "",
  "source_url": "",
  "confidence": 0.9
}

Environment:
    OLLAMA_HOST  — Ollama API base URL (default: http://localhost:11434)
    OLLAMA_MODEL — model name (default: llama3.2:3b)
"""

import json
import sys
import os
import re
import urllib.request
import urllib.error

OLLAMA_HOST = os.environ.get("OLLAMA_HOST", "http://localhost:11434")
DEFAULT_MODEL = os.environ.get("OLLAMA_MODEL", "llama3.2:3b")

# Maximum characters per chunk sent to the LLM.
# Large pages are split into overlapping chunks and results merged.
CHUNK_SIZE = 6000
CHUNK_OVERLAP = 500

EXTRACTION_PROMPT = """You are a documentation parser. Extract EVERY API function, method, class,
constructor, endpoint, or command mentioned in the following documentation text.
For each one, output a JSON object with these fields:

- "subject": the fully qualified name (e.g. "str.split", "asyncio.gather",
  "java.util.ArrayList.add", "express.Router.get", "std::sort")
- "predicate": a short (5-15 word) description of what it does
- "action": the verb/operation (e.g. "split", "gather", "add", "sort")
- "object": what it operates on (e.g. "string", "coroutines", "array")
- "parameters": array of parameter names (e.g. ["sep", "maxsplit"])
- "returns": return type description (e.g. "list of strings", "Future", "void")
- "deprecated": true if the text says this API is deprecated/removed
- "deprecated_since": version string if mentioned (e.g. "3.12")
- "replacement": what to use instead if deprecated

Rules:
1. ONLY extract APIs that are explicitly described in the provided text.
   Do NOT invent APIs from your own knowledge.
2. Include constructors, static methods, instance methods, module-level
   functions, CLI commands, HTTP endpoints — anything that is callable.
3. If the text mentions parameters, include their names.
4. If return types are documented, include them.
5. If the text says something is deprecated, mark deprecated=true and
   include the version and replacement if mentioned.
6. Output ONLY valid JSON — a JSON array of objects, no other text.
7. If no APIs are found, output an empty array: []

Documentation text:
"""


def strip_html(text: str) -> str:
    """Remove HTML tags, scripts, and styles, keeping text content."""
    # Remove scripts and styles entirely
    text = re.sub(r'<script[^>]*>.*?</script>', '', text,
                  flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r'<style[^>]*>.*?</style>', '', text,
                  flags=re.DOTALL | re.IGNORECASE)
    # Replace common block elements with newlines
    for tag in ['br', 'p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5',
                'h6', 'section', 'article', 'header', 'footer']:
        text = re.sub(f'<{tag}[^>]*>', '\n', text, flags=re.IGNORECASE)
        text = re.sub(f'</{tag}>', '\n', text, flags=re.IGNORECASE)
    # Remove remaining tags
    text = re.sub(r'<[^>]+>', '', text)
    # Decode common HTML entities
    text = text.replace('&', '&').replace('<', '<')
    text = text.replace('>', '>').replace('"', '"')
    text = text.replace('&#39;', "'").replace('&nbsp;', ' ')
    # Collapse whitespace
    text = re.sub(r'[ \t]+', ' ', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE,
               overlap: int = CHUNK_OVERLAP) -> list:
    """Split text into overlapping chunks."""
    if len(text) <= chunk_size:
        return [text]
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + chunk_size, len(text))
        chunks.append(text[start:end])
        start = end - overlap
    return chunks


def query_ollama(prompt: str, model: str = DEFAULT_MODEL,
                 temperature: float = 0.0, max_tokens: int = 4096) -> str:
    """Send prompt to Ollama and return response."""
    payload = json.dumps({
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens,
            "temperature": temperature,
        }
    }).encode("utf-8")

    req = urllib.request.Request(
        f"{OLLAMA_HOST}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST"
    )

    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("response", "").strip()
    except urllib.error.HTTPError as e:
        print(json.dumps({"error": f"HTTP {e.code}: {e.read().decode()}"}),
              file=sys.stderr)
        return ""
    except urllib.error.URLError as e:
        print(json.dumps({"error": f"Connection failed: {e.reason}"}),
              file=sys.stderr)
        return ""
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        return ""


def extract_json_array(text: str) -> list:
    """Extract a JSON array from LLM output that may have surrounding text."""
    # Try parsing the whole text as JSON
    text = text.strip()
    try:
        result = json.loads(text)
        if isinstance(result, list):
            return result
        if isinstance(result, dict):
            return [result]
    except json.JSONDecodeError:
        pass

    # Try to find a JSON array in the text
    start = text.find('[')
    end = text.rfind(']')
    if start >= 0 and end > start:
        try:
            return json.loads(text[start:end + 1])
        except json.JSONDecodeError:
            pass

    # Try to find JSON objects line by line
    objects = []
    for line in text.split('\n'):
        line = line.strip()
        if line.startswith('{') and line.endswith('}'):
            try:
                obj = json.loads(line)
                if isinstance(obj, dict):
                    objects.append(obj)
            except json.JSONDecodeError:
                pass
    if objects:
        return objects

    return []


def normalize_claim(claim: dict, source_url: str = "",
                     base_confidence: float = 0.9) -> dict:
    """Ensure all required fields exist with sensible defaults."""
    return {
        "subject": str(claim.get("subject", "")).strip(),
        "predicate": str(claim.get("predicate", "")).strip(),
        "action": str(claim.get("action", "")).strip(),
        "object": str(claim.get("object", "")).strip(),
        "parameters": claim.get("parameters", []),
        "returns": str(claim.get("returns", "")).strip(),
        "deprecated": bool(claim.get("deprecated", False)),
        "deprecated_since": str(claim.get("deprecated_since", "")).strip(),
        "replacement": str(claim.get("replacement", "")).strip(),
        "source_url": source_url,
        "confidence": float(claim.get("confidence", base_confidence)),
    }


def deduplicate_claims(claims: list) -> list:
    """Remove duplicate claims by subject name."""
    seen = set()
    unique = []
    for claim in claims:
        subj = claim.get("subject", "").strip().lower()
        if subj and subj not in seen:
            seen.add(subj)
            unique.append(claim)
    return unique


def extract_claims(content: str, source_url: str = "",
                    model: str = DEFAULT_MODEL,
                    language_hint: str = "") -> list:
    """Extract all API claims from raw HTML/Markdown content."""
    # Convert HTML to plain text
    if '<html' in content.lower() or '<div' in content.lower() or \
       '<body' in content.lower() or '<head' in content.lower():
        content = strip_html(content)

    if not content.strip():
        return []

    # For very long pages, chunk and process
    all_claims = []
    chunks = chunk_text(content)

    language_prefix = ""
    if language_hint:
        language_prefix = f"\n\nLanguage context: this documentation is for {language_hint}."

    for i, chunk in enumerate(chunks):
        prompt = EXTRACTION_PROMPT + chunk + language_prefix
        if len(chunks) > 1:
            prompt += f"\n\n(Chunk {i+1}/{len(chunks)} — continue extracting from where you left off)"

        response = query_ollama(prompt, model=model, temperature=0.0,
                                max_tokens=4096)
        if not response:
            continue

        claims = extract_json_array(response)
        for claim in claims:
            if isinstance(claim, dict) and claim.get("subject", "").strip():
                all_claims.append(
                    normalize_claim(claim, source_url=source_url))

    # Deduplicate by subject
    all_claims = deduplicate_claims(all_claims)
    return all_claims


def main():
    model = DEFAULT_MODEL
    source_url = ""
    language_hint = ""
    content = ""

    args = sys.argv[1:]
    i = 0
    while i < len(args):
        arg = args[i]
        if arg == "--file" and i + 1 < len(args):
            filepath = args[i + 1]
            try:
                with open(filepath, 'r') as f:
                    content = f.read()
            except Exception as e:
                print(json.dumps(
                    {"error": f"Failed to read file: {e}"}))
                sys.exit(1)
            i += 2
        elif arg == "--model" and i + 1 < len(args):
            model = args[i + 1]
            i += 2
        elif arg == "--language" and i + 1 < len(args):
            language_hint = args[i + 1]
            i += 2
        elif arg == "--url" and i + 1 < len(args):
            source_url = args[i + 1]
            i += 2
        else:
            i += 1

    if not content:
        # Read from stdin
        content = sys.stdin.read()

    if not content.strip():
        print(json.dumps(
            {"error": "No content provided", "claims": []}))
        sys.exit(0)

    claims = extract_claims(content, source_url=source_url,
                            model=model, language_hint=language_hint)

    output = {
        "success": True,
        "claim_count": len(claims),
        "claims": claims,
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()