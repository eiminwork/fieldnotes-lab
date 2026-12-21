"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_tree_traversal", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        tree = (1, [(2, []), (3, [(4, [])])])
        self.assertEqual(solution.preorder(tree), [1, 2, 3, 4])
        self.assertEqual(solution.postorder(tree), [2, 4, 3, 1])
        self.assertEqual(solution.preorder(None), [])
        self.assertEqual(solution.postorder(None), [])


if __name__ == "__main__":
    unittest.main()
