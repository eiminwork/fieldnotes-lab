"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_iterative_deepening_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        edges = {'s': [('a', 1), ('b', 1)], 'a': [('g', 1)], 'b': [], 'g': []}
        successors = lambda state: edges[state]
        goal = lambda state: state == 'g'
        self.assertEqual(solution.search('s', goal, successors, 2), ['s', 'a', 'g'])
        self.assertIsNone(solution.search('s', goal, successors, 1))
        self.assertEqual(solution.search('g', goal, successors, 0), ['g'])
        self.assertIsNone(solution.search('b', goal, successors, 3))
        with self.assertRaises(ValueError):
            solution.search('s', goal, successors, -1)


if __name__ == "__main__":
    unittest.main()
