"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_travelling_salesman", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        weights = [[0, 1, 2, 1], [1, 0, 1, 2], [2, 1, 0, 1], [1, 2, 1, 0]]
        for start in (0, 2):
            cost, route = solution.tour(weights, start)
            self.assertEqual(len(route), 5)
            self.assertEqual(route[0], start)
            self.assertEqual(route[-1], start)
            self.assertEqual(set(route[:-1]), {0, 1, 2, 3})
            self.assertEqual(cost, sum(weights[a][b] for a, b in zip(route, route[1:])))
        self.assertEqual(solution.tour([]), (0, []))
        self.assertEqual(solution.tour([[0]]), (0, [0, 0]))


if __name__ == "__main__":
    unittest.main()
