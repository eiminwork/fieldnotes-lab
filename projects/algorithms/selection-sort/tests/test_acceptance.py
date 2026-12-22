"""Independent behavioral checks, not complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest
import random

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("algorithms_selection_sort", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for values in ([], [1], [3, 1, 2, 1], [5, 4, 3, 2, 1], [-3, 0, -1]):
            with self.subTest(values=values):
                before = values.copy()
                result = solution.sort(values)
                self.assertEqual(result, sorted(before))
                self.assertEqual(values, before)
                self.assertIsNot(result, values)


    def test_duplicates_boundaries_and_small_generated_inputs(self):
        rng = random.Random(7)
        for size in range(32):
            values = [rng.randrange(-4, 5) for _ in range(size)]
            with self.subTest(size=size):
                before = values.copy()
                result = solution.sort(values)
                self.assertEqual(result, sorted(before))
                self.assertEqual(values, before)
                self.assertIsNot(result, values)


if __name__ == "__main__":
    unittest.main()
