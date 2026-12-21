"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_kruskal", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {0: [(1, 1), (2, 5)], 1: [(0, 1), (2, 2)], 2: [(0, 5), (1, 2)]}
        total, edges = solution.minimum_spanning_tree(graph)
        self.assertEqual(total, 3)
        self.assertEqual(len(edges), 2)
        self.assertEqual(sum(w for _, _, w in edges), total)
        self.assertEqual({frozenset((u, v)) for u, v, _ in edges}, {frozenset((0, 1)), frozenset((1, 2))})
        self.assertEqual(solution.minimum_spanning_tree({}), (0, []))
        self.assertEqual(solution.minimum_spanning_tree({0: []}), (0, []))
        with self.assertRaises(ValueError):
            solution.minimum_spanning_tree({0: [], 1: []})


if __name__ == "__main__":
    unittest.main()
