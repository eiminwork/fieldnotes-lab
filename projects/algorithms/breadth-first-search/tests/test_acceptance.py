"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_breadth_first_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {0: [1, 2], 1: [3], 2: [3], 3: [], 4: []}
        self.assertEqual(solution.traverse(graph, 0), [0, 1, 2, 3])
        self.assertEqual(solution.traverse({0: [1], 1: [0]}, 0), [0, 1])
        self.assertEqual(solution.traverse({0: []}, 0), [0])
        with self.assertRaises(KeyError):
            solution.traverse({}, 0)


if __name__ == "__main__":
    unittest.main()
