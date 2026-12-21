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

    def test_01_triangular(self):
        f = self.load("triangular").triangular
        for n, expected in [(0, 0), (1, 1), (3, 6), (4, 10), (50, 1275)]:
            with self.subTest(n=n):
                self.assertEqual(f(n), expected)

    def test_02_occurrences(self):
        f = self.load("occurrences").count_occurrences
        for values, target, expected in [([], 2, 0), ([2, 1, 2, 2], 2, 3),
                                         ([1, 3], 2, 0), ([0, 0], 0, 2)]:
            with self.subTest(values=values):
                before = values.copy()
                self.assertEqual(f(values, target), expected)
                self.assertEqual(values, before)

    def test_03_sequence(self):
        f = self.load("sequence").sequence
        for n, expected in [(0, 0), (1, 1), (2, 1), (3, 2), (4, 3), (5, 5), (12, 144)]:
            with self.subTest(n=n):
                self.assertEqual(f(n), expected)


if __name__ == "__main__":
    unittest.main()
