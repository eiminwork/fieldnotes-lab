# Tree Based Search

Independent algorithm practice.

## Independent Exercise

search(initial,is_goal,successors,strategy="bfs") returns a state path or None. successors returns ordered (next_state,unit_cost) pairs. Use tree search (no global repeated-state pruning); tests use finite acyclic spaces. bfs returns a shallowest path; dfs follows first-listed successor. Invalid strategy raises ValueError.

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project tree-based-search`.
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

### Search Nodes Versus States

<!-- Write your own explanation. -->

### Frontier Order

<!-- Write your own explanation. -->

### Repeated States And Cycles

<!-- Write your own explanation. -->

## Search Guarantees

<!-- Specify the variant and assumptions for every claim; BFS, DFS, tree search and graph search can differ. -->

| Property | Conditions | My argument / counterexample |
| --- | --- | --- |
| Completeness |  |  |
| Optimality |  |  |
| Termination |  |  |
| Duplicate handling |  |  |
| Goal-test timing |  |  |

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
<!-- Use arrays for frontier/explored snapshots. Add Nodes and Edges columns if a state graph is useful; do not invent unrecorded states. -->

| Step | Current | Frontier | Explored | g | h | f | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Use arrays for frontier/explored snapshots. Add Nodes and Edges columns if a state graph is useful; do not invent unrecorded states. -->

| Step | Current | Frontier | Explored | g | h | f | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Measure | Bound | Assumptions |
| --- | --- | --- |
| Time |  |  |
| Expansions / generated states |  |  |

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
