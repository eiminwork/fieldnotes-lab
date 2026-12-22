"""Independent behavioral checks, not complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("algorithms_balanced_parentheses", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for text, expected in [('', True), ('abc', True), ('{a[()]}', True), ('([)]', False), (')(', False), ('(()', False), ('[]{}()', True)]:
            with self.subTest(text=text):
                self.assertIs(solution.is_balanced(text), expected)


if __name__ == "__main__":
    unittest.main()
