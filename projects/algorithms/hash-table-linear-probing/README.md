# Hash Table Linear Probing

Independent algorithm practice.

## Independent Exercise

LinearProbingTable(capacity=8, hash_function=hash) supports set(key,value)->None, get(key), remove(key)->bool and len. Missing get raises KeyError. Updates retain size; deletion preserves collision searches. Capacity must be positive (ValueError otherwise). Fixed capacity: inserting a new key into a full table raises OverflowError; updating an existing full-table key still works. State your chosen hashing terminology explicitly in your notes.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project hash-table-linear-probing`.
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

<!-- Separate hash code, index, slots/buckets, load and deletion markers. -->

| Component | Meaning | Empty value / invariant |
| --- | --- | --- |

## Pseudocode

<!-- Write the required operations/variants yourself. Keep the interface above distinct from the algorithm core. -->

### set

```text

```

### get

```text

```

### remove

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
<!-- Slots/buckets can be JSON arrays, including nested buckets. Record empty/deleted states and your deletion strategy explicitly. -->

| Step | Operation | Key | Index | Slots / Buckets | Probes | Result |
| --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Slots/buckets can be JSON arrays, including nested buckets. Record empty/deleted states and your deletion strategy explicitly. -->

| Step | Operation | Key | Index | Slots / Buckets | Probes | Result |
| --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Operation | Best | Average | Worst | Assumptions |
| --- | --- | --- | --- | --- |
| set |  |  |  |  |
| get |  |  |  |  |
| remove |  |  |  |  |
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
