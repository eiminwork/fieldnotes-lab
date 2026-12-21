"""Behavioral checks only; explanations and reference diagrams need manual review."""
import ast
from pathlib import Path
import subprocess
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src"


class AcceptanceTests(unittest.TestCase):
    def run_script(self, filename):
        script = SOURCE / filename
        self.assertTrue(script.is_file(), f"Implement src/{filename}; see exercises/INTRO.md")
        result = subprocess.run([sys.executable, str(script)], input="", text=True,
                                capture_output=True, timeout=3, cwd=SOURCE.parent)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip().splitlines()

    def test_01_reading_shelf(self):
        lines = self.run_script("reading_shelf.py")
        self.assertGreaterEqual(len(lines), 4)
        self.assertEqual(lines[:2], ["Maps", "Logic"])
        self.assertEqual(ast.literal_eval(lines[2]), ["Trees", "Graphs"])
        self.assertEqual(ast.literal_eval(lines[3]), ["Maps", "Trees", "Graphs", "Logic", "Python"])

    def test_02_contact_index(self):
        lines = self.run_script("contact_index.py")
        self.assertGreaterEqual(len(lines), 2)
        self.assertEqual(ast.literal_eval(lines[0]), {"Ada": 3, "Bo": 2, "Cy": 1})
        self.assertEqual(ast.literal_eval(lines[1]), ["Ada", "Bo", "Cy"])

    def test_03_copy_lab(self):
        lines = self.run_script("copy_lab.py")
        self.assertGreaterEqual(len(lines), 4)
        original, alias, shallow, deep = [ast.literal_eval(line) for line in lines[:4]]
        self.assertEqual(original, alias)
        self.assertEqual(original, shallow)
        self.assertEqual(deep, [["draft"], ["review"]])
        self.assertEqual(original[1], ["review"])
        self.assertEqual(original[0][0], "draft")
        self.assertEqual(len(original), 2)
        self.assertIsInstance(original[0][0], str)


if __name__ == "__main__":
    unittest.main()
