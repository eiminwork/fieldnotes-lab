"""Independent behavioral checks, not complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest
import random

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("algorithms_linear_search", SOURCE)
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


    def test_duplicates_boundaries_and_small_generated_inputs(self):
        rng = random.Random(7)
        for size in range(32):
            data = [rng.randrange(-4, 5) for _ in range(size)]
            for target in (-5, -1, 0, 4, 5):
                expected = data.index(target) if target in data else -1
                for name in ("search", "search_recursive"):
                    with self.subTest(size=size, target=target, name=name):
                        before = data.copy()
                        self.assertEqual(getattr(solution, name)(data, target), expected)
                        self.assertEqual(data, before)


if __name__ == "__main__":
    unittest.main()
