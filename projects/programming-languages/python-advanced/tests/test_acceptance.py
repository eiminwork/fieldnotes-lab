import asyncio
import importlib
import inspect
import io
from pathlib import Path
import sys
import unittest

SOURCE = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(SOURCE))


class AcceptanceTests(unittest.TestCase):
    def load(self, name):
        self.assertTrue((SOURCE / f"{name}.py").is_file(), f"Implement src/{name}.py; see exercises/INTRO.md")
        return importlib.import_module(name)

    def test_01_iterator_lab(self):
        f = self.load("iterator_lab").word_lengths
        self.assertTrue(inspect.isgeneratorfunction(f))
        result = f(["map", "", "tree"])
        self.assertEqual(list(result), [3, 0, 4])
        self.assertEqual(list(result), [])
        self.assertEqual(list(f([])), [])
        result = f(["ok", None])
        self.assertEqual(next(result), 2)
        with self.assertRaises(TypeError):
            next(result)

    def test_02_resource_lab(self):
        m = self.load("resource_lab")

        def example(value, *, suffix="!"):
            """Synthetic callable used only to test wrapping."""
            if value is None:
                raise ValueError("synthetic failure")
            return value + suffix

        wrapped = m.count_calls(example)
        self.assertEqual(wrapped.calls, 0)
        self.assertEqual(wrapped("hi", suffix="?"), "hi?")
        self.assertEqual(wrapped.calls, 1)
        self.assertEqual(wrapped.__name__, example.__name__)
        self.assertEqual(wrapped.__doc__, example.__doc__)
        with self.assertRaises(ValueError):
            wrapped(None)
        self.assertEqual(wrapped.calls, 2)
        with m.open_text() as resource:
            self.assertIsInstance(resource, io.StringIO)
            self.assertFalse(resource.closed)
            resource.write("practice")
        self.assertTrue(resource.closed)
        with self.assertRaisesRegex(ValueError, "body failure"):
            with m.open_text() as failed_resource:
                raise ValueError("body failure")
        self.assertTrue(failed_resource.closed)

    def test_03_reading_queue(self):
        Queue = self.load("reading_queue").ReadingQueue
        q = Queue(["Maps", "Trees"])
        self.assertEqual(len(q), 2)
        self.assertEqual(list(q), ["Maps", "Trees"])
        self.assertEqual(list(q), ["Maps", "Trees"])
        self.assertIsInstance(repr(q), str)
        self.assertEqual(len(Queue([])), 0)
        self.assertEqual(list(Queue([])), [])

    def test_04_timing_lab(self):
        f = self.load("timing_lab").delayed_label
        self.assertTrue(inspect.iscoroutinefunction(f))

        async def check():
            self.assertEqual(await asyncio.wait_for(f("one", 0), 1), "one")
            results = await asyncio.wait_for(asyncio.gather(f("a", 0), f("b", 0)), 1)
            self.assertEqual(results, ["a", "b"])
            task = asyncio.create_task(f("cancel", 10))
            await asyncio.sleep(0)
            task.cancel()
            with self.assertRaises(asyncio.CancelledError):
                await asyncio.wait_for(task, 1)

        asyncio.run(check())


if __name__ == "__main__":
    unittest.main()
