"""Runner regressions use synthetic fixtures, never student implementations."""
import importlib.util
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("runner", Path(__file__).with_name("test_algorithms.py"))
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)


class RunnerTests(unittest.TestCase):
    def call_child(self, directory, collect):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            return runner.child(directory, collect)

    def fixture(self, directory, source, status="Planned", theory=False):
        p = Path(directory)
        (p / "src").mkdir(exist_ok=True)
        (p / "src/solution.py").write_text(source)
        (p / "tests").mkdir(exist_ok=True)
        (p / "tests/test_acceptance.py").write_text("import unittest\nclass Check(unittest.TestCase):\n    def test_fixture(self):\n        self.assertTrue(True)\n")
        (p / "README.md").write_text("\n".join(f"## {h}\n" for h in (runner.THEORY_HEADINGS if theory else runner.HEADINGS)))
        (p / "project.json").write_text(json.dumps({"id": p.name, "title": "Fixture", "summary": "Synthetic", "status": status, "languages": ["Python"], "tags": ["algorithms"] + (["theory"] if theory else [])}))
        return p

    def test_stub_and_partial_implementation_detection(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, 'def task():\n    """Student interface."""\n    raise NotImplementedError("unfinished")\n')
            self.assertFalse(runner.has_implementation(p))
            (p / "src/solution.py").write_text("def task():\n    pass\n")
            self.assertTrue(runner.has_implementation(p))
            (p / "src/solution.py").write_text("")
            self.assertTrue(runner.has_implementation(p))

    def test_schema_and_one_markdown_boundary(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "def task():\n    raise NotImplementedError\n")
            with patch.object(runner, "invoke", return_value=True):
                self.assertFalse(runner.validate(p)[1])
                (p / "EXTRA.md").write_text("unwanted")
                with self.assertRaises(ValueError):
                    runner.validate(p)

    def test_no_tests_is_not_validation(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "")
            (p / "tests/test_acceptance.py").write_text("")
            with self.assertRaises(ValueError):
                self.call_child(p, collect=True)

    def test_collection_does_not_execute_assertions(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "")
            (p / "tests/test_acceptance.py").write_text("import unittest\nclass Check(unittest.TestCase):\n    def test_fixture(self):\n        self.fail('synthetic failure')\n")
            self.assertEqual(self.call_child(p, collect=True), 0)
            self.assertEqual(self.call_child(p, collect=False), 1)

    def test_project_boundary_and_roster(self):
        ids = runner.project_ids()
        self.assertTrue({"linear-search", "binary-search", "merge-sort"}.issubset(ids))
        self.assertEqual(ids, sorted(set(ids)))
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as result:
            runner.main(["--project", "../../research/black-box-comparison"])
        self.assertEqual(result.exception.code, 2)

    def test_skipped_test_is_not_passing_evidence(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "")
            (p / "tests/test_acceptance.py").write_text("import unittest\nclass Check(unittest.TestCase):\n    @unittest.skip('unfinished')\n    def test_fixture(self):\n        pass\n")
            self.assertEqual(self.call_child(p, collect=False), 1)

    def test_default_does_not_claim_untouched_stubs_pass(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "def task():\n    raise NotImplementedError\n")
            metadata = {"status": "Planned"}
            with patch.object(runner, "project_ids", return_value=[p.name]), patch.object(runner, "AREA", p.parent), patch.object(runner, "validate", return_value=(metadata, False)), patch.object(runner, "invoke", return_value=False) as invoke, contextlib.redirect_stdout(io.StringIO()) as output:
                self.assertEqual(runner.main([]), 0)
                invoke.assert_not_called()
                self.assertIn("1 UNIMPLEMENTED (not passed)", output.getvalue())
                self.assertEqual(runner.main(["--project", p.name]), 1)
                self.assertEqual(invoke.call_count, 1)

    def test_partial_work_runs_even_while_metadata_is_planned(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "def task():\n    pass\n")
            with patch.object(runner, "project_ids", return_value=[p.name]), patch.object(runner, "AREA", p.parent), patch.object(runner, "validate", return_value=({"status": "Planned"}, False)), patch.object(runner, "invoke", return_value=False) as invoke, contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(runner.main([]), 1)
                invoke.assert_called_once()

    def test_theory_has_its_own_sections_without_fake_implementation_tests(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(d, "", theory=True)
            with patch.object(runner, "invoke") as invoke:
                self.assertTrue(runner.validate(p)[1])
                invoke.assert_not_called()

    def test_roster_does_not_depend_on_curriculum_markdown(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "example"
            p.mkdir()
            self.fixture(p, "")
            metadata = json.loads((p / "project.json").read_text())
            metadata["tags"] = ["learning", "algorithms"]
            (p / "project.json").write_text(json.dumps(metadata))
            with patch.object(runner, "AREA", Path(d)):
                self.assertEqual(runner.project_ids(), ["example"])


if __name__ == "__main__":
    unittest.main()
