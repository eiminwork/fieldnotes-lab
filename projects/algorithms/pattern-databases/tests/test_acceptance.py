"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_pattern_databases", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        graph = {0: [1], 1: [0, 2], 2: [1], 3: []}
        self.assertEqual(solution.build_pattern_database(graph, 2), {2: 0, 1: 1, 0: 2})
        self.assertEqual(solution.build_pattern_database({0: []}, 0), {0: 0})
        with self.assertRaises(KeyError):
            solution.build_pattern_database({}, 0)


if __name__ == "__main__":
    unittest.main()
