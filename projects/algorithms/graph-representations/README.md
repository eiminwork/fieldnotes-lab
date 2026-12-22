# Graph Representations

Independent algorithm practice.

## Independent Exercise

Directed unweighted graphs are dicts of vertex -> ordered neighbor list, with every endpoint present as a key. adjacency_matrix(graph) returns (vertices, matrix) in dictionary insertion order, with integer 0/1 entries. adjacency_list(vertices,matrix) reverses it. Empty is ([],[]) / {}.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project graph-representations`.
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

### Directed / Undirected Representation

<!-- Write your own explanation. -->

### Vertex Order And Index Mapping

<!-- Write your own explanation. -->

### Matrices Versus Lists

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
<!-- Vertices and Matrix use JSON arrays; adjacency lists use a JSON object. Preserve the recorded vertex order. -->

| Step | Vertices | Adjacency list | Matrix | Observation |
| --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Vertices and Matrix use JSON arrays; adjacency lists use a JSON object. Preserve the recorded vertex order. -->

| Step | Vertices | Adjacency list | Matrix | Observation |
| --- | --- | --- | --- | --- |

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
