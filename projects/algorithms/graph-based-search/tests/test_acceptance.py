"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_graph_based_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        edges = {'s': [('a', 1), ('b', 1)], 'a': [('g', 1)], 'b': [], 'g': []}
        successors = lambda state: edges[state]
        goal = lambda state: state == 'g'
        edges['b'] = [('s', 1)]
        self.assertEqual(solution.search('s', goal, successors), ['s', 'a', 'g'])
        self.assertEqual(solution.search('g', goal, successors), ['g'])
        self.assertIsNone(solution.search('s', lambda state: state == 'missing', successors))


if __name__ == "__main__":
    unittest.main()
