# Binary Heap

Independent algorithm practice.

## Independent Exercise

MinHeap(values=()) is an array-backed binary min-heap. push(value)->None; pop() removes/returns minimum; peek() returns minimum without removal; len returns count. Empty pop/peek raises IndexError. Keep duplicates; do not mutate a supplied list.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project binary-heap`.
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

### Shape And Order Properties

<!-- Write your own explanation. -->

### Array Indices

<!-- Write your own explanation. -->

### Sift Operations And Priority Queue

<!-- Write your own explanation. -->

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

### push

```text

```

### pop

```text

```

### peek

```text

```

### __len__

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
<!-- Heap is the recorded array, for example JSON notation. Do not infer missing updates. -->

| Step | Operation | Heap | i | j | Result |
| --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Heap is the recorded array, for example JSON notation. Do not infer missing updates. -->

| Step | Operation | Heap | i | j | Result |
| --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Operation | Best | Average | Worst | Assumptions |
| --- | --- | --- | --- | --- |
| push |  |  |  |  |
| pop |  |  |  |  |
| peek |  |  |  |  |
| __len__ |  |  |  |  |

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
