"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_tree_representations", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        tree = (1, [(2, []), (3, [(4, [])])])
        sibling = (1, (2, None, (3, (4, None, None), None)), None)
        self.assertEqual(solution.to_sibling(tree), sibling)
        self.assertEqual(solution.to_children(sibling), tree)
        self.assertIsNone(solution.to_sibling(None))
        self.assertIsNone(solution.to_children(None))


if __name__ == "__main__":
    unittest.main()
