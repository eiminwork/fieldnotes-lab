"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_doubly_linked_list", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        items = solution.DoublyLinkedList()
        self.assertEqual(items.to_list(), [])
        self.assertEqual(len(items), 0)
        self.assertEqual(items.find(7), -1)
        self.assertFalse(items.remove(7))
        self.assertIsNone(items.append(2))
        self.assertIsNone(items.prepend(1))
        items.append(2)
        self.assertEqual(items.to_list(), [1, 2, 2])
        self.assertEqual(items.find(2), 1)
        self.assertTrue(items.remove(2))
        self.assertEqual(items.to_list(), [1, 2])
        copy = items.to_list()
        copy.append(99)
        self.assertEqual(len(items), 2)
        items.remove(1)
        items.remove(2)
        self.assertEqual(items.to_list(), [])
        items.append(4)
        self.assertEqual(items.to_list(), [4])
        items.append(5)
        self.assertEqual(items.reversed_list(), [5, 4])


if __name__ == "__main__":
    unittest.main()
