# Python Collections Basics

Prerequisite: [Fundamentals](../python-fundamentals/README.md).

## Lesson: Which Collection?

| Type | Useful for | Important behavior |
| --- | --- | --- |
| `list` | A sequence that can change | Ordered; integer indexing; duplicates allowed |
| `tuple` | A fixed group of values | Immutable sequence; its elements can still be mutable objects |
| `dict` | Looking up a value by a key | Unique hashable keys; insertion order preserved |
| `set` | Membership and unique values | Hashable members; no specified iteration order or integer indexing |

```python
colors = ["blue", "green", "red"]
print(colors[0])       # blue: indices start at zero
print(colors[-1])      # red: count from the end
print(colors[1:3])     # ['green', 'red']: stop excluded
colors.append("gold")
```

A slice `[start:stop:step]` selects a range; indexing selects one element.
Out-of-range indexing raises `IndexError`, while a slice can be empty.
`append` changes the list. Many mutating methods, including `list.sort()`, return
`None`; `sorted(colors)` instead constructs a new list.

For tuples, `point = (2, 9)` can be unpacked with `x, y = point`. A one-element
tuple needs a comma: `(2,)`, not `(2)`. You cannot assign to `point[0]`.

```python
stock = {"pens": 3, "folders": 2}
print(stock["pens"])             # 3
print(stock.get("erasers", 0))   # 0: a supplied default, not an inserted key
for item, quantity in stock.items():
    print(item, quantity)
```

`stock[missing_key]` raises `KeyError`. Assigning an existing key replaces its
value. `set()` is an empty set; `{}` is an empty dictionary. `a | b`, `a & b` and
`a - b` are set union, intersection and difference. Sort a set's values explicitly
when a task needs deterministic display order. A list is not a valid dict key.

## Lesson: References Are Not Copies

```python
original = ["blue"]
alias = original
alias.append("green")
print(original)       # ['blue', 'green']
```

Both names refer to one list. Draw two arrows to one box, not two independent
boxes. `original.copy()` creates another outer list. For a nested structure,
a shallow copy still shares the inner objects. `copy.deepcopy()` recursively
copies ordinary nested collection data; inspect what must actually be independent
before choosing it. Immutability of an outer tuple does not freeze a list inside it.

**Predict first:** after copying `[["blue"]]` with `.copy()`, would appending to
the inner list through the copy affect the original? Draw the references, then check.

## Lesson: Comprehensions

```python
initials = [word[0] for word in ["map", "tree", "graph"]]
print(initials)       # ['m', 't', 'g']
```

Read this as "one expression for each item". An optional final `if condition`
filters items. Dictionary and set comprehensions use braces. Start with a normal
loop when control flow is complicated; a comprehension is not a goal in itself.

Reference: [Python data structures](https://docs.python.org/3/tutorial/datastructures.html).
