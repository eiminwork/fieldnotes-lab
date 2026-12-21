"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_hash_functions", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for text in ('', 'Ada', 'Python'):
            code = solution.hash_code(text)
            self.assertIsInstance(code, int)
            self.assertEqual(code, solution.hash_code(text))
        for code, capacity, expected in [(12, 5, 2), (-1, 5, 4), (0, 3, 0)]:
            self.assertEqual(solution.compress(code, capacity), expected)
        for capacity in (0, -1):
            with self.assertRaises(ValueError):
                solution.compress(1, capacity)


if __name__ == "__main__":
    unittest.main()
