"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_queue", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        items = solution.Queue()
        self.assertEqual(len(items), 0)
        with self.assertRaises(IndexError):
            items.peek()
        with self.assertRaises(IndexError):
            items.dequeue()
        for value in [1, 2, 3]:
            self.assertIsNone(items.enqueue(value))
        self.assertEqual(items.peek(), 1)
        self.assertEqual(len(items), 3)
        self.assertEqual([items.dequeue() for _ in range(3)], [1, 2, 3])
        self.assertEqual(len(items), 0)
        items.enqueue(9)
        self.assertEqual(items.dequeue(), 9)


if __name__ == "__main__":
    unittest.main()
