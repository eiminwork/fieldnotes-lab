# Testing And Debugging Exercises

Read the [basics](../BASICS.md), especially the unittest example, first.

## Shared Contract

Each filename below is relative to `src/`. Modules are importable without input
or output side effects. Supplied acceptance tests use selectors `test_01`, `test_02`
and `test_03` for the corresponding exercises. Also write your own tests as requested.
Use unittest for this independent project,
not as a claim about a yet-unprovided official course framework. Predict expected
results before implementation.

## 1. Design Cases Before Code

File: `field_count.py`. Specify tests for `count_fields(text: str) -> int`, then
implement it yourself. Split a string on commas, strip whitespace around each
field, and count only fields that remain nonempty. This is intentionally not a
CSV parser: quoted commas/escaping are outside the contract. The input is a string.

Examples: `"red, blue"` gives 2; `" , red,, blue, "` gives 2; `""` and `",,,"`
give 0; `"red red"` gives 1. Include these behavioral categories, then add a
new case and explain what mistake it could expose. Name the test module
`tests/test_fields.py`. An import error is not evidence that your counting logic failed.

Recall: without this code, write cases for a different delimiter-based contract.
State how changing the treatment of empty fields changes the expected results.

## 2. A Controlled Debugging Experiment

File: `notebook_totals.py`. Independently write `total_pages(counts: list[int]) -> int`
for nonnegative integers. Return the sum, with 0 for an empty list; do not mutate
the supplied list. Write `tests/test_totals.py` with at least empty, one-item,
zero-containing and multi-item examples. For `[2, 0, 5]`, expect 7.

Only after you have a verified version in this project, make a **temporary copy**
inside this project for a controlled bug: skip the last item. Do not alter your
real Fundamentals scripts or tests. Predict which case should fail, inspect the
actual result, and trace the loop's boundaries. Restore the correct behavior
yourself and record the hypothesis, observation and correction. The temporary
fault is an experiment you introduce, not a defect presumed in your previous work.

Recall: diagnose a different deliberately introduced boundary error without
looking back at this fix. Explain why a one-item test can be more revealing than
a large input, and why restoring a passing case alone is insufficient.

## 3. Test Exceptions And Independence

File: `positive_amount.py`. Write `require_positive(value: int) -> int`, returning
the supplied integer unchanged when it is greater than zero and raising
`ValueError` otherwise. Inputs are integers; handling other types is outside scope.
Write `tests/test_positive.py` using an exception assertion for 0 and a negative
integer, plus successful cases for 1 and another positive integer.

Inspect the exception in one manual call and identify its traceback frame in
your source. Tests must not depend on execution order or on a previous test's
mutable global state. Explain which expected outcomes come from the contract
and which additional cases you chose yourself.

Recall: independently write a test for a new validation rule and explain why
checking a returned value is not the same as checking for a raised exception.
