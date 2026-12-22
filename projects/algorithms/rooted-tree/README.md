# Rooted Tree

Independent algorithm practice.

## Independent Exercise

Node(value, children=()) exposes value and a per-instance children list holding ordered child references. find(root,value) returns the first matching node in preorder, or None; root=None is empty. Do not share default children between nodes.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project rooted-tree`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

<!-- Explain the topic in your own words. -->

## Contract And Assumptions

### Stored Data And Representation

<!-- Write your own explanation. -->

### Operations And Return Values

<!-- Write your own explanation. -->

### Keys / Duplicates / Ordering

<!-- Write your own explanation. -->

### Ownership And Mutation

<!-- Write your own explanation. -->

### Empty Structure And Invalid Operations

<!-- Write your own explanation. -->

## Representation

<!-- Draw the representation and distinguish stored references from mathematical properties. -->

| Component | Meaning | Empty value / invariant |
| --- | --- | --- |

## Specific Properties

### Root, Parent, Child And Leaf

<!-- Write your own explanation. -->

### Depth, Height And Subtree

<!-- Write your own explanation. -->

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

### find

```text

```

## Invariant And Correctness

### Representation Invariant

<!-- Write your own explanation. -->

### Before An Operation

<!-- Write your own explanation. -->

### Preservation During Updates

<!-- Write your own explanation. -->

### Return Value And Termination

<!-- Write your own explanation. -->

## Manual Trace And Examples

### Typical Operation / Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Nodes: A:7, B:2. Edges: A>B. Record visit/output order as an array; use unique IDs even for equal values. -->

| Step | Operation | Nodes | Edges | Root | Current | Output |
| --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Nodes: A:7, B:2. Edges: A>B. Record visit/output order as an array; use unique IDs even for equal values. -->

| Step | Operation | Nodes | Edges | Root | Current | Output |
| --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Operation | Best | Average | Worst | Assumptions |
| --- | --- | --- | --- | --- |
| find |  |  |  |  |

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
