"""Scoped algorithm checks. Untouched stubs are reported, never claimed as passing."""
import argparse
import ast
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
AREA = ROOT / "projects" / "algorithms"
HEADINGS = (
    "Explanation", "Contract And Assumptions", "Pseudocode",
    "Invariant And Correctness", "Manual Trace And Examples",
    "Time Complexity", "Space Complexity", "Edge Cases",
    "Important Notes", "References",
)
THEORY_HEADINGS = (
    "Explanation", "Definitions", "Claims And Arguments", "Worked Examples",
    "Practice Questions", "Connections", "Important Notes", "References",
)


def project_ids():
    ids = []
    for directory in sorted(AREA.iterdir()):
        if not directory.is_dir() or directory.is_symlink():
            continue
        file = directory / "project.json"
        if not file.is_file() or file.is_symlink():
            continue
        metadata = json.loads(file.read_text())
        if {"learning", "algorithms"}.issubset(metadata.get("tags", [])):
            if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", directory.name):
                raise ValueError("Invalid algorithm identifier")
            ids.append(directory.name)
    if not ids:
        raise ValueError("No algorithm study projects found")
    return ids


def has_implementation(directory):
    definitions = []
    for source in (directory / "src").rglob("*.py"):
        tree = ast.parse(source.read_text(), filename=str(source))
        definitions.extend(n for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)))
    if not definitions:
        return True  # Deleted/empty interfaces must not silently disable tests.
    for function in definitions:
        body = function.body
        if body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
            body = body[1:]
        if len(body) != 1 or not isinstance(body[0], ast.Raise):
            return True
        error = body[0].exc
        if isinstance(error, ast.Call):
            error = error.func
        if not isinstance(error, ast.Name) or error.id != "NotImplementedError":
            return True
    return False


def child(directory, collect):
    """Import/collect in a separate process, avoiding cross-project module caches."""
    sys.modules.pop("test_acceptance", None)
    loader = unittest.TestLoader()
    suite = loader.discover(str(directory / "tests"), pattern="test_*.py", top_level_dir=str(directory / "tests"))
    errors = loader.errors
    if errors:
        raise ValueError("\n".join(errors))
    count = suite.countTestCases()
    if not count:
        raise ValueError("No acceptance tests collected")
    if collect:
        print(f"Collected {count} test(s)")
        return 0
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if result.skipped or result.expectedFailures:
        print("Skipped/expected-failure tests cannot certify an implementation", file=sys.stderr)
        return 1
    return 0 if result.wasSuccessful() else 1


def invoke(directory, collect=False):
    env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
    command = [sys.executable, "-B", str(Path(__file__).resolve()), "--_child", directory.name]
    if collect:
        command.append("--check")
    try:
        result = subprocess.run(command, cwd=directory, env=env, text=True,
                                capture_output=True, timeout=30)
    except subprocess.TimeoutExpired:
        print(f"{directory.name}: test timeout (30 seconds)", file=sys.stderr)
        return False
    if not collect or result.returncode:
        print((result.stdout + result.stderr)[-16000:], end="")
    return result.returncode == 0


def validate(directory):
    for file in directory.rglob("*"):
        if file.is_symlink():
            raise ValueError(f"Symbolic links not allowed: {file}")
    metadata = json.loads((directory / "project.json").read_text())
    if set(metadata) != {"id", "title", "summary", "status", "languages", "tags"}:
        raise ValueError(f"Invalid metadata schema: {directory.name}")
    if metadata["id"] != directory.name or "algorithms" not in metadata["tags"]:
        raise ValueError(f"Invalid algorithm identity: {directory.name}")
    if metadata["status"] not in {"Planned", "In progress", "Completed", "Archived"}:
        raise ValueError(f"Invalid status: {directory.name}")
    if list(directory.rglob("*.md")) != [directory / "README.md"]:
        raise ValueError(f"Exactly one Markdown file required: {directory.name}")
    readme = (directory / "README.md").read_text()
    theory = "theory" in metadata["tags"]
    required = THEORY_HEADINGS if theory else HEADINGS
    if not all(f"## {heading}\n" in readme for heading in required):
        raise ValueError(f"Missing worksheet section: {directory.name}")
    if not theory:
        if not (directory / "src/solution.py").is_file() or not (directory / "tests/test_acceptance.py").is_file():
            raise ValueError(f"Missing interfaces/tests: {directory.name}")
        for source in [*(directory / "src").rglob("*.py"), *(directory / "tests").rglob("*.py")]:
            ast.parse(source.read_text(), filename=str(source))
        if not invoke(directory, collect=True):
            raise ValueError(f"Test collection failed: {directory.name}")
    return metadata, theory


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--project", help="Run this project even if still a stub")
    group.add_argument("--all", action="store_true", help="Run all implementation suites, including unfinished ones")
    parser.add_argument("--check", action="store_true", help="Validate structure, syntax and test collection only")
    parser.add_argument("--_child", help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    ids = project_ids()
    requested = args._child or args.project
    if requested and requested not in ids:
        parser.error("Unknown algorithm project (use an exact curriculum identifier)")
    if args._child:
        return child(AREA / args._child, args.check)
    passed, failed, unfinished, theory_count = [], [], [], 0
    for name in ids:
        if args.project and name != args.project:
            continue
        directory = AREA / name
        metadata, theory = validate(directory)
        if theory:
            theory_count += 1
            if args.project:
                print(f"{name}: THEORY -- manual assessment, no automatic grade")
            continue
        started = has_implementation(directory) or metadata["status"] in {"In progress", "Completed"}
        if args.check:
            continue
        if not (args.project or args.all or started):
            unfinished.append(name)
            continue
        print(f"Testing {name}", flush=True)
        (passed if invoke(directory) else failed).append(name)
    if args.check:
        print(f"Scaffold validation only: {1 if args.project else len(ids)} projects; imports/collection checked, no implementation assertions executed.")
    else:
        summary = (f"Algorithm suites: {len(passed)} passed, {len(failed)} failed; "
                   f"{len(unfinished)} UNIMPLEMENTED (not passed); {theory_count} theory worksheets (manual).")
        print(summary)
        if not passed and not failed:
            print("No implementation tests ran. Green scaffold checks do NOT mean algorithms are implemented.")
        if unfinished:
            print("Unimplemented: " + ", ".join(unfinished))
        if os.environ.get("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf8") as output:
                output.write("## Algorithm Test Coverage\n\n" + summary + "\n\nUntouched stubs are not counted as passing. Theory requires manual review.\n")
    return 1 if failed else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, SyntaxError) as error:
        print(f"Algorithm validation failed: {error}", file=sys.stderr)
        raise SystemExit(1)
