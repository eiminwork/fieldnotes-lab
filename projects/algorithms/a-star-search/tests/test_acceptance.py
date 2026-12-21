"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_a_star_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        edges = {'s': [('a', 3), ('b', 1)], 'a': [('g', 2)], 'b': [('a', 1), ('g', 5)], 'g': []}
        successors = lambda state: edges[state]
        goal = lambda state: state == 'g'
        h = {'s': 4, 'a': 0, 'b': 3, 'g': 0}
        self.assertEqual(solution.search('s', goal, successors, h.__getitem__), (['s', 'b', 'a', 'g'], 4))
        self.assertEqual(solution.search('g', goal, successors, h.__getitem__), (['g'], 0))
        self.assertIsNone(solution.search('g', lambda state: False, successors, h.__getitem__))
        with self.assertRaises(ValueError):
            solution.search(0, lambda state: state == 1, lambda state: [(1, -1)], lambda state: 0)


if __name__ == "__main__":
    unittest.main()
