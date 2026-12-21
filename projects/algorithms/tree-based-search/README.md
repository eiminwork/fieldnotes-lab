# Tree Based Search

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 6.

## Independent Exercise

search(initial,is_goal,successors,strategy="bfs") returns a state path or None. successors returns ordered (next_state,unit_cost) pairs. Use tree search (no global repeated-state pruning); tests use finite acyclic spaces. bfs returns a shallowest path; dfs follows first-listed successor. Invalid strategy raises ValueError.

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project tree-based-search`.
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
