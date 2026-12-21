"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_hash_table_linear_probing", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        with self.assertRaises(ValueError):
            solution.LinearProbingTable(0)
        table = solution.LinearProbingTable(capacity=3, hash_function=lambda key: 0)
        self.assertEqual(len(table), 0)
        for key, value in [('a', 1), ('b', 2), ('c', 3)]:
            self.assertIsNone(table.set(key, value))
        self.assertEqual(len(table), 3)
        table.set('b', 20)
        self.assertEqual(table.get('b'), 20)
        self.assertTrue(table.remove('a'))
        self.assertEqual(table.get('c'), 3)
        self.assertFalse(table.remove('absent'))
        with self.assertRaises(KeyError):
            table.get('a')
        table.set('d', 4)
        self.assertEqual(table.get('d'), 4)
        with self.assertRaises(OverflowError):
            table.set('e', 5)


if __name__ == "__main__":
    unittest.main()
