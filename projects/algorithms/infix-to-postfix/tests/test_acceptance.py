"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_infix_to_postfix", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for tokens, expected in [([], []), (['2', '+', '3', '*', '4'], ['2', '3', '4', '*', '+']), (['(', '2', '+', '3', ')', '*', '4'], ['2', '3', '+', '4', '*']), (['8', '-', '3', '-', '1'], ['8', '3', '-', '1', '-'])]:
            self.assertEqual(solution.convert(tokens), expected)
        with self.assertRaises(ValueError):
            solution.convert(['(', '1', '+', '2'])


if __name__ == "__main__":
    unittest.main()
