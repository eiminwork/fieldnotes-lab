# Doubly Linked List

Independent algorithm practice.

## Independent Exercise

DoublyLinkedList() is an empty linked-node structure. append/prepend return None; find returns the first index or -1; remove deletes the first match and returns a bool. to_list returns a new list; len reports size. Use both link directions; reversed_list returns values backwards.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project doubly-linked-list`.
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

<!-- Draw node fields, links and anchors. Use stable node IDs. -->

| Component | Meaning | Empty value / invariant |
| --- | --- | --- |

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

### append

```text

```

### prepend

```text

```

### find

```text

```

### remove

```text

```

### to_list

```text

```

### __len__

```text

```

### reversed_list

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
<!-- Nodes: A:7, B:2. Links: A>B. Use stable IDs; record only actual states. -->

| Step | Operation | Nodes | Links | Head | Tail | Current | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Nodes: A:7, B:2. Links: A>B. Use stable IDs; record only actual states. -->

| Step | Operation | Nodes | Links | Head | Tail | Current | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Operation | Best | Average | Worst | Assumptions |
| --- | --- | --- | --- | --- |
| append |  |  |  |  |
| prepend |  |  |  |  |
| find |  |  |  |  |
| remove |  |  |  |  |
| to_list |  |  |  |  |
| __len__ |  |  |  |  |
| reversed_list |  |  |  |  |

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
