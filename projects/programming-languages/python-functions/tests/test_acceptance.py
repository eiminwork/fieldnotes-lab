import importlib
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(SOURCE))


class AcceptanceTests(unittest.TestCase):
    def load(self, name):
        self.assertTrue((SOURCE / f"{name}.py").is_file(), f"Implement src/{name}.py; see exercises/INTRO.md")
        return importlib.import_module(name)

    def test_01_text_tools(self):
        f = self.load("text_tools").format_label
        self.assertEqual(f("  Notebook "), "Item: Notebook")
        self.assertEqual(f("Pen", prefix="Supply"), "Supply: Pen")
        self.assertEqual(f(""), "Item: ")
        self.assertEqual(f("  Two  words  "), "Item: Two  words")

    def test_02_list_tools(self):
        m = self.load("list_tools")
        for original in ([], ["draft"]):
            with self.subTest(original=original):
                before = original.copy()
                result = m.with_tag(original, "read")
                self.assertEqual(result, before + ["read"])
                self.assertEqual(original, before)
                self.assertIsNot(result, original)
                alias = original
                self.assertIsNone(m.add_tag_in_place(original, "read"))
                self.assertEqual(alias, before + ["read"])

    def test_03_session_tools(self):
        f = self.load("session_tools").start_notes
        first, second = f(), f()
        self.assertEqual(first, [])
        self.assertEqual(second, [])
        self.assertIsNot(first, second)
        first.append("only first")
        self.assertEqual(second, [])
        initial = ["goal"]
        result = f(initial)
        self.assertEqual(result, initial)
        self.assertIsNot(result, initial)
        result.append("new")
        self.assertEqual(initial, ["goal"])


if __name__ == "__main__":
    unittest.main()
