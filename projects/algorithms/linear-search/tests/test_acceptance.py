"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_linear_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for name in ('search', 'search_recursive'):
            f = getattr(solution, name)
            for data, target, expected in [([], 2, -1), ([1], 1, 0), ([1, 2, 2, 2, 5], 2, 1), ([1, 2, 5], 4, -1), ([1, 2, 5], 5, 2)]:
                with self.subTest(name=name, data=data, target=target):
                    before = data.copy()
                    self.assertEqual(f(data, target), expected)
                    self.assertEqual(data, before)
        self.assertEqual(solution.search([8, 2, 8, 1], 8), 0)
        self.assertEqual(solution.search_recursive([8, 2, 8, 1], 1), 3)


if __name__ == "__main__":
    unittest.main()
