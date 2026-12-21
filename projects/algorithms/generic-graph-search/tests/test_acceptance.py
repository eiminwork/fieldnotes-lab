"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_generic_graph_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {0: [1, 2], 1: [3], 2: [3], 3: [], 4: []}
        self.assertEqual(solution.search(graph, 0, 'bfs'), [0, 1, 2, 3])
        self.assertEqual(solution.search(graph, 0, 'dfs'), [0, 1, 3, 2])
        self.assertEqual(solution.search({0: [0]}, 0), [0])
        with self.assertRaises(KeyError):
            solution.search({}, 0)
        with self.assertRaises(ValueError):
            solution.search(graph, 0, 'other')


if __name__ == "__main__":
    unittest.main()
