# Travelling Salesman

Independent algorithm practice.

## Independent Exercise

tour(weights,start=0) returns (cost,path) for a valid closed tour of a complete symmetric nonnegative distance matrix: each vertex once before returning to start. Empty returns (0,[]); one vertex returns (0,[0,0]). Report the actual edge sum. These independent tests check tour validity only, NOT optimality or an approximation guarantee.

Choose and document an approximation method and its assumptions before adding guarantee tests; existing checks validate tour bookkeeping only.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project travelling-salesman`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

<!-- Explain the topic in your own words. -->

## Contract And Assumptions

### Graph / Input Representation

<!-- Write your own explanation. -->

### Directedness And Weight Domain

<!-- Write your own explanation. -->

### Result And Tie Handling

<!-- Write your own explanation. -->

### Mutation

<!-- Write your own explanation. -->

### Empty / Disconnected / Invalid Input

<!-- Write your own explanation. -->

## Specific Properties

### Tour Versus Spanning Tree

<!-- Write your own explanation. -->

### Exact Versus Approximate Solution

<!-- Write your own explanation. -->

### Triangle Inequality And Guarantee

<!-- Write your own explanation. -->

## Approximation Guarantee

| Method | Quality / bound | Assumptions | My argument |
| --- | --- | --- | --- |

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

```text

```

## Invariant And Correctness

### Initial State

<!-- Write your own explanation. -->

### Preservation At Each Step

<!-- Write your own explanation. -->

### Result And Termination

<!-- Write your own explanation. -->

## Manual Trace And Examples

### Typical Operation / Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Vertices: A, B, C. Edges: A>B:4 (directed) or A~B:4 (undirected). Use arrays for frontier/visited; record costs/components exactly. -->

| Step | Current | Vertices | Edges | Frontier | Visited | Distances / Components | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Vertices: A, B, C. Edges: A>B:4 (directed) or A~B:4 (undirected). Use arrays for frontier/visited; record costs/components exactly. -->

| Step | Current | Vertices | Edges | Frontier | Visited | Distances / Components | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Method | Time | Assumptions |
| --- | --- | --- |
| Exact approach |  |  |
| Approximation approach |  |  |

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
