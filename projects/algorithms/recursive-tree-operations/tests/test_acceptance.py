"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_recursive_tree_operations", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        tree = (1, [(2, []), (3, [(4, [])])])
        self.assertEqual(solution.size(tree), 4)
        self.assertEqual(solution.height(tree), 2)
        self.assertEqual(solution.leaf_count(tree), 2)
        self.assertEqual(solution.size(None), 0)
        self.assertEqual(solution.height(None), -1)
        self.assertEqual(solution.leaf_count(None), 0)
        self.assertEqual(solution.height(('leaf', [])), 0)


if __name__ == "__main__":
    unittest.main()
