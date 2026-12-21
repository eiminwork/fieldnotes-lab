"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_dijkstra", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {'s': [('a', 5), ('b', 1)], 'b': [('a', 1)], 'a': [], 'x': []}
        self.assertEqual(solution.shortest_paths(graph, 's'), {'s': 0, 'b': 1, 'a': 2, 'x': float('inf')})
        self.assertEqual(solution.shortest_paths({0: [(1, 0)], 1: []}, 0), {0: 0, 1: 0})
        with self.assertRaises(KeyError):
            solution.shortest_paths({}, 0)
        with self.assertRaises(ValueError):
            solution.shortest_paths({0: [(1, -1)], 1: []}, 0)


if __name__ == "__main__":
    unittest.main()
