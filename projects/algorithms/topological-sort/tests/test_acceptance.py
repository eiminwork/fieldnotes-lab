"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_topological_sort", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {'a': ['c'], 'b': ['c'], 'c': [], 'd': []}
        order = solution.topological_sort(graph)
        self.assertEqual(len(order), 4)
        self.assertEqual(set(order), set(graph))
        self.assertLess(order.index('a'), order.index('c'))
        self.assertLess(order.index('b'), order.index('c'))
        self.assertEqual(solution.topological_sort({}), [])
        for cyclic in ({0: [0]}, {0: [1], 1: [0]}):
            with self.assertRaises(ValueError):
                solution.topological_sort(cyclic)


if __name__ == "__main__":
    unittest.main()
