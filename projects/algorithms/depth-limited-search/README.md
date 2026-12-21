# Depth Limited Search

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 6.

## Independent Exercise

search(initial,is_goal,successors,limit) returns (status,path). status is found/cutoff/failure; path is a state list only for found, otherwise None. Depth counts edges; test goal before the cutoff. Non-goal depth limit returns cutoff; exhaustion before it returns failure. Negative limit raises ValueError. Finite tree, unit costs.

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project depth-limited-search`.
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
