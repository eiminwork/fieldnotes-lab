# Hash Table Linear Probing

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 3.

## Independent Exercise

LinearProbingTable(capacity=8, hash_function=hash) supports set(key,value)->None, get(key), remove(key)->bool and len. Missing get raises KeyError. Updates retain size; deletion preserves collision searches. Capacity must be positive (ValueError otherwise). Fixed capacity: inserting a new key into a full table raises OverflowError; updating an existing full-table key still works. Verify the course labels closed/open hashing before writing terminology notes.

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project hash-table-linear-probing`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

<!-- Fill in yourself. -->

## Contract And Assumptions

<!-- Fill in yourself. -->

## Pseudocode

```text

```

## Invariant And Correctness

<!-- Fill in yourself. -->

## Manual Trace And Examples

<!-- Fill in yourself. -->

## Time Complexity

| Case | Bound | Reason |
| --- | --- | --- |
| Best | | |
| Average | | |
| Worst | | |

## Space Complexity

| Measure | Bound | Reason |
| --- | --- | --- |
| Auxiliary | | |
| Total | | |

## Edge Cases

<!-- Fill in yourself. -->

## Important Notes

<!-- Fill in yourself. -->

## Course References

<!-- Fill in yourself. -->
