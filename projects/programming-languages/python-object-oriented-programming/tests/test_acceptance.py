import importlib
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(SOURCE))


class AcceptanceTests(unittest.TestCase):
    def load(self, name):
        self.assertTrue((SOURCE / f"{name}.py").is_file(), f"Implement src/{name}.py; see exercises/INTRO.md")
        return importlib.import_module(name)

    def test_01_study_card(self):
        Card = self.load("study_card").StudyCard
        a, b = Card("Loops"), Card("Loops")
        self.assertIs(a.done, False)
        self.assertEqual(a.describe(), "TODO: Loops")
        alias = a
        self.assertIsNone(a.mark_done())
        self.assertIs(alias.done, True)
        self.assertIs(b.done, False)
        self.assertEqual(a.describe(), "DONE: Loops")
        self.assertEqual(Card("").describe(), "TODO: ")

    def test_02_study_plan(self):
        Card = self.load("study_card").StudyCard
        m = self.load("study_plan")
        plan, other = m.StudyPlan(), m.StudyPlan()
        self.assertIsNone(plan.first_pending())
        a, b = Card("A"), Card("B")
        self.assertIsNone(plan.add(a))
        plan.add(b)
        self.assertIsNone(other.first_pending())
        self.assertIs(plan.first_pending(), a)
        a.mark_done()
        self.assertIs(plan.first_pending(), b)
        b.mark_done()
        self.assertIsNone(plan.first_pending())
        self.assertIsNone(other.first_pending())
        review = m.ReviewCard("Trees")
        self.assertIsInstance(review, Card)
        self.assertEqual(review.describe(), "REVIEW TODO: Trees")
        review.mark_done()
        self.assertEqual(review.describe(), "REVIEW DONE: Trees")

    def test_03_course_key(self):
        Key = self.load("course_key").CourseKey
        a, b = Key("ALGORITHMS"), Key("ALGORITHMS")
        self.assertIsNot(a, b)
        self.assertEqual(a, b)
        self.assertEqual(hash(a), hash(b))
        self.assertEqual(len({a, b}), 1)
        self.assertEqual({a: "value"}[b], "value")
        self.assertNotEqual(a, Key("algorithms"))
        self.assertNotEqual(a, "ALGORITHMS")
        self.assertIs(a.__eq__(object()), NotImplemented)


if __name__ == "__main__":
    unittest.main()
