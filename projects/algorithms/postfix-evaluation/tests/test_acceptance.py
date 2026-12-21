"""Original behavioral checks; not official course tests or complexity proofs."""
import importlib.util
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src" / "solution.py"
spec = importlib.util.spec_from_file_location("ccsa_postfix_evaluation", SOURCE)
solution = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = solution
spec.loader.exec_module(solution)


class AcceptanceTests(unittest.TestCase):
    def test_contract(self):
        for tokens, expected in [(['2', '3', '+'], 5), (['8', '3', '-'], 5), (['8', '2', '/'], 4), (['-2', '3', '*', '4', '+'], -2)]:
            self.assertEqual(solution.evaluate(tokens), expected)
        for tokens in ([], ['1', '+'], ['1', '2'], ['x'], ['1', '2', '?']):
            with self.subTest(tokens=tokens), self.assertRaises(ValueError):
                solution.evaluate(tokens)
        with self.assertRaises(ZeroDivisionError):
            solution.evaluate(['1', '0', '/'])


if __name__ == "__main__":
    unittest.main()
