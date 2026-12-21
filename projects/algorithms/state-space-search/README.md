# State Space Search

CCSA, Stijn Lievens, HOGENT, 10 September 2026: Chapter 6.

## Independent Exercise

Problem(initial, actions, transition, goal_test, cost) holds an initial state and callbacks. successors(state) returns ordered (action,next_state,cost) triples from those callbacks; is_goal(state) returns the goal-test result. Cost callback accepts (state,action,next_state).

This is an original independent contract, not an official supplied course interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project state-space-search`.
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
