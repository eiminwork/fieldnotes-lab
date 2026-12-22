# Prim

Independent algorithm practice.

## Independent Exercise

minimum_spanning_tree(graph, start=None) returns (total_weight, edges), where edges are (u,v,weight) triples. Graph is a symmetric undirected weighted adjacency-list dict. Return any MST, no repeated undirected edges. Empty/single vertex yields (0,[]); disconnected nonempty graphs raise ValueError. Negative weights are allowed.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project prim`.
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

### Growing Component

<!-- Write your own explanation. -->

### Crossing-Edge Choice

<!-- Write your own explanation. -->

### Disconnected Graphs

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
