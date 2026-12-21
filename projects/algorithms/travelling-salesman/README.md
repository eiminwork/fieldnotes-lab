# Travelling Salesman

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 5.

## Independent Exercise

tour(weights,start=0) returns (cost,path) for a valid closed tour of a complete symmetric nonnegative distance matrix: each vertex once before returning to start. Empty returns (0,[]); one vertex returns (0,[0,0]). Report the actual edge sum. These independent tests check tour validity only, NOT optimality or the course approximation.

Verify the exact triangle-inequality approximation and guarantee against your private notes before implementing that course variant; it is deliberately not invented here.

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project travelling-salesman`.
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
