"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_associative_array_applications", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        items = ['a', 'b', 'a', 'c', 'b']
        self.assertEqual(solution.frequencies(items), {'a': 2, 'b': 2, 'c': 1})
        self.assertEqual(solution.first_unique(items), 'c')
        self.assertEqual(items, ['a', 'b', 'a', 'c', 'b'])
        self.assertEqual(solution.frequencies([]), {})
        self.assertIsNone(solution.first_unique([]))
        self.assertIsNone(solution.first_unique(['a', 'a']))


if __name__ == "__main__":
    unittest.main()
