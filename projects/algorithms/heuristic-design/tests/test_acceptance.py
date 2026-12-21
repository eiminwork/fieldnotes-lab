"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_heuristic_design", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for point, goal, expected in [((0, 0), (0, 0), 0), ((1, 2), (4, 6), 7), ((-2, 3), (2, -1), 8)]:
            self.assertEqual(solution.manhattan(point, goal), expected)
            self.assertEqual(solution.manhattan(goal, point), expected)


if __name__ == "__main__":
    unittest.main()
