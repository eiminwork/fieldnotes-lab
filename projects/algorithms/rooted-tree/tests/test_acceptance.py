"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_rooted_tree", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        a, b = solution.Node('x'), solution.Node('x')
        root = solution.Node('r', [a, solution.Node('b', [b])])
        self.assertIs(solution.find(root, 'x'), a)
        self.assertIs(solution.find(root, 'r'), root)
        self.assertIsNone(solution.find(root, 'missing'))
        self.assertIsNone(solution.find(None, 'r'))
        other = solution.Node('other')
        a.children.append(solution.Node('new'))
        self.assertEqual(list(other.children), [])


if __name__ == "__main__":
    unittest.main()
