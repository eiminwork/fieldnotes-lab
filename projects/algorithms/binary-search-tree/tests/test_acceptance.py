"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_binary_search_tree", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        tree = solution.BinarySearchTree()
        self.assertEqual(tree.inorder(), [])
        self.assertFalse(tree.delete(9))
        for value in [5, 3, 7, 2, 4, 6, 8]:
            self.assertTrue(tree.insert(value))
        self.assertFalse(tree.insert(5))
        self.assertTrue(tree.contains(4))
        self.assertFalse(tree.contains(9))
        for value in [2, 3, 5]:
            self.assertTrue(tree.delete(value))
        self.assertEqual(tree.inorder(), [4, 6, 7, 8])
        self.assertFalse(tree.contains(5))


if __name__ == "__main__":
    unittest.main()
