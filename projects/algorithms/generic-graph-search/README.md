# Generic Graph Search

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 5.

## Independent Exercise

search(graph,start,strategy="bfs") returns reachable vertices in discovery order. Graph is an ordered adjacency-list dict. bfs uses FIFO; dfs matches recursive first-listed-neighbor-first order. Visit each vertex once; missing start raises KeyError; unsupported strategy raises ValueError.

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project generic-graph-search`.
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
