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

    def test_01_field_count(self):
        f = self.load("field_count").count_fields
        for text, expected in [("red, blue", 2), (" , red,, blue, ", 2),
                               ("", 0), (",,,", 0), ("red red", 1), ("   ", 0)]:
            with self.subTest(text=text):
                self.assertEqual(f(text), expected)

    def test_02_notebook_totals(self):
        f = self.load("notebook_totals").total_pages
        for values, expected in [([], 0), ([4], 4), ([2, 0, 5], 7), ([0, 0], 0)]:
            with self.subTest(values=values):
                before = values.copy()
                self.assertEqual(f(values), expected)
                self.assertEqual(values, before)

    def test_03_positive_amount(self):
        f = self.load("positive_amount").require_positive
        for value in (1, 7):
            self.assertEqual(f(value), value)
        for value in (0, -1, -30):
            with self.subTest(value=value), self.assertRaises(ValueError):
                f(value)


if __name__ == "__main__":
    unittest.main()
