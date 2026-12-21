# Python Recursion Exercises

Read the [basics](../BASICS.md), then trace one call before implementing.

## Shared Contract

Each filename below is relative to `src/`. Write importable functions, without
top-level input or printing. Inputs satisfy the stated domains; validation outside
those domains is not required here. Use recursion for these exercises; you may
later compare an iterative version separately. Do not raise the recursion limit.
Examples are independent manual checks; no official test interfaces are assumed.

## 1. A Mathematical Sum

File: `triangular.py`. Write `triangular(n: int) -> int` for n in 0..50. Its result
is the sum of all integers from 1 through n; the sum for n = 0 is 0. Express the
result in terms of a smaller instance of the same problem, not a closed formula,
`sum()` or a loop. State the base case in words before writing code.

Examples: `triangular(0)` is 0, `triangular(1)` is 1, `triangular(4)` is 10.
Trace every call and return for n = 3. Explain why adding the current n differs
from merely making another call. Determine the number of calls and maximum
simultaneously active frames as functions of n.

Recall: independently define and implement a related sum with different terms.
Give its domain, smallest value and strictly decreasing quantity first.

## 2. Count One Value

File: `occurrences.py`. Write `count_occurrences(values: list[int], target: int) -> int`
recursively. Lists have at most 50 elements. Return the number of elements equal
to target, without modifying the list. Do not use the list's built-in `count()`.
An empty list contains zero occurrences. Choose slicing or an index helper and
state that choice explicitly in your notes.

Examples: `([], 2)` gives 0; `([2, 1, 2, 2], 2)` gives 3; `([1, 3], 2)` gives 0.
Trace a list with two elements. Explain how each call contributes to the result,
and show that the supplied list remains unchanged. If you slice, account for
the copies instead of claiming constant extra memory.

Recall: recursively check a different simple property of a flat list, specifying
the empty-list result and proving that each call approaches it.

## 3. Repeated Subproblems

File: `sequence.py`. Define `sequence(n: int) -> int` for n in 0..12, with values
0 at n = 0, 1 at n = 1, and each later value the sum of the preceding two values.
Write the direct recursive definition yourself. Do not add caching yet: the
point is to observe duplicated subproblems, not optimize them away immediately.

Examples: values at n = 2, 3, 4 and 5 are 1, 2, 3 and 5. Draw the call tree for
n = 4, including every repeated call. Distinguish the total number of calls from
maximum stack depth; these are not the same measure. Explain why input limits
are small and why measuring one fast example does not prove linear complexity.

Recall: without this code, describe how retaining previously computed results
could change repeated work. Do not claim a new optimized implementation exists
until you independently write and verify it in a later exercise.
