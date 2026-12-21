# Python Testing And Debugging Basics

Prerequisite: [Functions](../python-functions/README.md).

## Lesson: Expected Versus Actual

A test calls code with a chosen input and compares its actual behavior to an
independently determined expectation. An expected result must come from the
contract, not from asking the same possibly buggy implementation for an answer.
Choose ordinary inputs, boundaries and empty/invalid cases where specified.

```python
import unittest

class StringBehaviorTests(unittest.TestCase):
    def test_uppercase(self):
        self.assertEqual("Ada".upper(), "ADA")
```

This example tests a built-in string operation, not an assigned function.
`TestCase` gives assertion methods. Methods beginning `test_` are discovered.
`assertEqual` compares values; `assertTrue` checks truth. `with self.assertRaises(...)`
checks that the enclosed operation raises the named exception. Test cases should
be independent: one test's execution must not secretly prepare another's state.

`assert condition` is a useful development check, but Python can remove it with
optimization (`-O`). It is not a substitute for required public-input validation.
`raise ValueError("reason")` is an explicit way for your code to reject a value
outside a stated contract. Do not invent validation requirements the task never had.

## Lesson: Read A Traceback

Start with the final exception name and message. Locate the relevant frame in
your own source, then inspect the line and values it was operating on.
`NameError` suggests a missing/misspelled name; `TypeError` suggests incompatible
operations; `ValueError` suggests an unacceptable value; `IndexError` suggests an
invalid position. A test failure is different from the test runner failing to
import your module. Fix collection/import errors before interpreting assertions.

## Lesson: Debug Without Random Edits

1. Reproduce the smallest input that demonstrates the problem.
2. Predict the state after each step and state a specific hypothesis.
3. Use a short trace table, temporary local diagnostic output, or a breakpoint.
4. Inspect the actual values and compare them to the prediction.
5. Change one relevant thing, rerun the failing test, then rerun the scoped suite.
6. Remove temporary output that violates a public output contract.

In an already configured Python debugger, set a breakpoint beside a line number,
run/debug the script and inspect variables. Step over runs a call without entering
it; step into follows the call. If no debugger is configured, paper traces and
small manual calls are enough to begin; no editor configuration is added here.
Do not silently edit tests to accept an incorrect answer.

References: [unittest](https://docs.python.org/3/library/unittest.html),
[errors and exceptions](https://docs.python.org/3/tutorial/errors.html).
