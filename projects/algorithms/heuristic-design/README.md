# Heuristic Design

Independent algorithm practice.

## Independent Exercise

manhattan(point,goal) returns grid L1 distance between integer coordinate pairs. Tests check arithmetic only; admissibility, consistency, relaxed problems, dominance and combination conditions belong in your own analysis.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project heuristic-design`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

<!-- Explain the topic in your own words. -->

## Contract And Assumptions

### State Encoding And Successors

<!-- Write your own explanation. -->

### Initial State And Goal Test

<!-- Write your own explanation. -->

### Costs And Heuristic Assumptions

<!-- Write your own explanation. -->

### Result And Failure / Cutoff

<!-- Write your own explanation. -->

### Repeated-State Policy

<!-- Write your own explanation. -->

## Specific Properties

### Relaxation

<!-- Write your own explanation. -->

### Admissibility And Consistency Arguments

<!-- Write your own explanation. -->

### Dominance And Safe Combination

<!-- Write your own explanation. -->

## Heuristic Properties

| Property | Conditions | My argument / counterexample |
| --- | --- | --- |
| Admissibility |  |  |
| Consistency |  |  |
| Dominance |  |  |
| Safe combination |  |  |

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

```text

```

## Invariant And Correctness

### Frontier / Explored Invariant

<!-- Write your own explanation. -->

### Progress Or Cutoff

<!-- Write your own explanation. -->

### Goal Result And Guarantee Conditions

<!-- Write your own explanation. -->

## Manual Trace And Examples

### Typical Operation / Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Record the evidence for each estimate; an unverified heuristic value is not proof of admissibility. -->

| State | h | Known cost / lower bound | Comparison | Conclusion |
| --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Record the evidence for each estimate; an unverified heuristic value is not proof of admissibility. -->

| State | h | Known cost / lower bound | Comparison | Conclusion |
| --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Measure | Bound | Assumptions |
| --- | --- | --- |
| Heuristic evaluation |  |  |
| Precomputation |  |  |

## Space Complexity

**Counting convention**:
<!-- Separate representation/storage, temporary work, frontier and recursion; say whether output counts. -->

| Measure | Bound | Reason |
| --- | --- | --- |
| Stored representation |  |  |
| Auxiliary |  |  |
| Total |  |  |

## Edge Cases

| Case | Input / state | Expected behavior | Why |
| --- | --- | --- | --- |

## Important Notes

<!-- Record pitfalls, representation trade-offs, assumptions and unresolved questions. -->

## References

<!-- Add references you actually consulted. -->
