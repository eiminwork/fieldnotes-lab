"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_binary_tree", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        tree = (2, (1, None, None), (3, None, (4, None, None)))
        self.assertEqual(solution.inorder(tree), [1, 2, 3, 4])
        self.assertEqual(solution.size(tree), 4)
        self.assertEqual(solution.height(tree), 2)
        self.assertEqual(solution.inorder(None), [])
        self.assertEqual(solution.size(None), 0)
        self.assertEqual(solution.height(None), -1)


if __name__ == "__main__":
    unittest.main()
