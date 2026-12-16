"""Original public CLI contracts, not official course tests or solutions."""

from pathlib import Path
import subprocess
import sys
import unittest


SOURCE = Path(__file__).resolve().parents[1] / "src"


class AcceptanceTests(unittest.TestCase):
    def run_script(self, filename, stdin=""):
        script = SOURCE / filename
        self.assertTrue(
            script.is_file(),
            f"Implement src/{filename} independently; see exercises/INTRO.md.",
        )
        try:
            result = subprocess.run(
                [sys.executable, str(script)],
                input=stdin,
                text=True,
                capture_output=True,
                cwd=SOURCE.parent,
                timeout=2,
                check=False,
            )
        except subprocess.TimeoutExpired:
            self.fail(f"{filename} did not terminate within 2 seconds.")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stderr, "", "Unexpected error output")
        return result.stdout.strip()

    def test_01_variables(self):
        self.assertEqual(self.run_script("variables.py"), "90")

    def test_02_temperature(self):
        for value, expected in [(0, 32), (100, 212), (-40, -40), (12.5, 54.5)]:
            with self.subTest(celsius=value):
                output = self.run_script("temperature.py", f"{value}\n")
                self.assertAlmostEqual(float(output), expected, places=6)

    def test_03_permission(self):
        for stdin, expected in [
            ("17\n0\n", "False"), ("18\n0\n", "True"),
            ("12\n1\n", "True"), ("25\n1\n", "True"),
            ("0\n0\n", "False"),
        ]:
            with self.subTest(stdin=stdin):
                self.assertEqual(self.run_script("permission.py", stdin), expected)

    def test_04_sign(self):
        for value, expected in [(-9, "negative"), (0, "zero"), (11, "positive")]:
            with self.subTest(value=value):
                self.assertEqual(self.run_script("sign.py", f"{value}\n"), expected)

    def test_05_squares(self):
        for value, expected in [(0, "0"), (1, "1"), (4, "30"), (10, "385")]:
            with self.subTest(n=value):
                self.assertEqual(self.run_script("squares.py", f"{value}\n"), expected)

    def test_06_countdown(self):
        for value, expected in [(0, "Go"), (1, "1\nGo"), (3, "3\n2\n1\nGo")]:
            with self.subTest(n=value):
                self.assertEqual(self.run_script("countdown.py", f"{value}\n"), expected)

    def test_07_readings(self):
        for stdin, expected in [
            ("-1\n", "0\n0"), ("0\n-1\n", "1\n0"),
            ("4\n0\n7\n-1\n", "3\n11"),
        ]:
            with self.subTest(stdin=stdin):
                self.assertEqual(self.run_script("readings.py", stdin), expected)

    def test_08_budget(self):
        for stdin, expected in [
            ("0\n-1\n", "0\n0\n0\nwithin"),
            ("500\n200\n300\n-1\n", "2\n500\n0\nwithin"),
            ("500\n200\n400\n-1\n", "2\n600\n-100\nover"),
            ("500\n0\n125\n-1\n", "2\n125\n375\nwithin"),
        ]:
            with self.subTest(stdin=stdin):
                self.assertEqual(self.run_script("budget.py", stdin), expected)


if __name__ == "__main__":
    unittest.main()
