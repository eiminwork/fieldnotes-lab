"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_graph_representations", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {'a': ['b'], 'b': [], 'c': ['a']}
        vertices, matrix = solution.adjacency_matrix(graph)
        self.assertEqual(vertices, ['a', 'b', 'c'])
        self.assertEqual(matrix, [[0, 1, 0], [0, 0, 0], [1, 0, 0]])
        self.assertEqual(solution.adjacency_list(vertices, matrix), graph)
        self.assertEqual(solution.adjacency_matrix({}), ([], []))
        self.assertEqual(solution.adjacency_list([], []), {})


if __name__ == "__main__":
    unittest.main()
