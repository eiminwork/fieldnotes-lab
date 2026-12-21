"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_binary_heap", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        values = [4, 1, 3, 1]
        heap = solution.MinHeap(values)
        self.assertEqual(values, [4, 1, 3, 1])
        self.assertEqual(heap.peek(), 1)
        self.assertIsNone(heap.push(-1))
        self.assertEqual(len(heap), 5)
        self.assertEqual([heap.pop() for _ in range(5)], [-1, 1, 1, 3, 4])
        with self.assertRaises(IndexError):
            heap.pop()
        with self.assertRaises(IndexError):
            heap.peek()


if __name__ == "__main__":
    unittest.main()
