# Topological Sort

Independent algorithm practice.

## Independent Exercise

topological_sort(graph) returns all vertices in a valid topological order (any tie order), including isolated vertices. Directed adjacency-list graph; a cycle raises ValueError. Empty returns [].

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project topological-sort`.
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

### DAG Assumption

<!-- Write your own explanation. -->

### Order Verification

<!-- Write your own explanation. -->

### Cycle Detection

<!-- Write your own explanation. -->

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

| Representation | Time | Assumptions |
| --- | --- | --- |
| Adjacency list |  |  |
| Adjacency matrix |  |  |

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
