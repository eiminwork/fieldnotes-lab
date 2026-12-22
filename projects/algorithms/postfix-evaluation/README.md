# Postfix Evaluation

Independent algorithm practice.

## Independent Exercise

evaluate(tokens) accepts integer strings and binary + - * / tokens. / is true division. Return the numeric result; empty input, insufficient operands, unknown tokens or leftover operands raise ValueError. Division by zero raises ZeroDivisionError. No eval().

Independent practice interface.

Implement `src/solution.py`. Tests: `python3 -m unittest discover -s tests -v`.
From the repository root: `python3 scripts/test_algorithms.py --project postfix-evaluation`.
A NotImplementedError means the exercise is unfinished, not passed.

## Explanation

<!-- Explain the topic in your own words. -->

## Contract And Assumptions

### Token And Operator Domain

<!-- Write your own explanation. -->

### Precedence And Associativity

<!-- Write your own explanation. -->

### Output

<!-- Write your own explanation. -->

### Malformed Input

<!-- Write your own explanation. -->

## Stack Rules

### What Each Stack Stores

<!-- Write your own explanation. -->

### Operand / Operator Order

<!-- Write your own explanation. -->

### Error Conditions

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
<!-- Use arrays for stack/output snapshots; state which end is the top. -->

| Step | Token | Operand stack | Operator stack | Output | Error |
| --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

### Boundary Or Failure Case

**Start**:
<!-- Write the initial representation, inputs and assumptions. -->

**Trace**:
<!-- Use arrays for stack/output snapshots; state which end is the top. -->

| Step | Token | Operand stack | Operator stack | Output | Error |
| --- | --- | --- | --- | --- | --- |

**Result**:
<!-- Write the actual result and explain it. -->

## Time Complexity

**Input size**:
<!-- Define relevant quantities: size, height, vertices/edges, load, branching factor, depth, costs, etc. -->

| Phase | Time | Assumptions |
| --- | --- | --- |
| Token processing |  |  |
| Whole expression |  |  |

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
