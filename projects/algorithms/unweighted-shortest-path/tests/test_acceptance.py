"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_unweighted_shortest_path", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {0: [1, 2], 1: [3], 2: [3], 3: [], 4: []}
        result = solution.shortest_path(graph, 0, 3)
        self.assertIn(result, ([0, 1, 3], [0, 2, 3]))
        self.assertIsNone(solution.shortest_path(graph, 0, 4))
        self.assertEqual(solution.shortest_path(graph, 0, 0), [0])
        with self.assertRaises(KeyError):
            solution.shortest_path({}, 0, 1)


if __name__ == "__main__":
    unittest.main()
