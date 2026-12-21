"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_state_space_search", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        problem = solution.Problem(0, actions=lambda state: [1] if state < 2 else [], transition=lambda state, action: state + action, goal_test=lambda state: state == 2, cost=lambda state, action, next_state: 1)
        self.assertEqual(problem.initial, 0)
        self.assertEqual(problem.successors(0), [(1, 1, 1)])
        self.assertEqual(problem.successors(2), [])
        self.assertFalse(problem.is_goal(0))
        self.assertTrue(problem.is_goal(2))


if __name__ == "__main__":
    unittest.main()
