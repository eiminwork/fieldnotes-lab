# Python Cheatsheet

[Learning path](python.md) | [Fundamentals basics](../../projects/programming-languages/python-fundamentals/BASICS.md) | [Python and Algorithms roadmap](python-and-algorithms.md)

Keep this open during learning. Cover it during a deliberate independent recall
attempt. Examples are syntax references, not answers to the project exercises.
Sections after loops are for later subjects; you do not need them all on day one.

## Java / JavaScript To Python

| Familiar idea | Python |
| --- | --- |
| `let name = ...` / typed local declaration | `name = ...`; no declaration keyword |
| `{ ... }` blocks | A colon and consistent indentation, normally four spaces |
| `true`, `false`, `null` | `True`, `False`, `None` |
| `&&`, `||`, `!` | `and`, `or`, `not` |
| `else if` | `elif` |
| `===` in JavaScript | Usually `==` for value equality; not `is` |
| `// comment` | `# comment`; `//` is floor division |
| `obj.method()` | `obj.method()`; methods still use parentheses |
| `array.length` / `string.length()` | `len(items)` / `len(text)` |
| String interpolation | `f"Hello {name}"` |
| Increment `i++` | `i += 1` |
| Exponentiation | `base ** exponent`, not `^` |

## Names, Values And Numbers

```python
name = "Ada"             # str
attempts = 2             # int
ratio = 0.5              # float
ready = False            # bool
result = None            # no result yet; not the string "None"
attempts += 1
type(attempts)           # int (the type object)
```

`=` assigns, `==` compares values, `is` compares object identity. Use
`value is None`; do not use `is` to compare numeric or string values.
Names reference objects. Types belong to objects, not to declared local variables.

| Expression | Result / meaning |
| --- | --- |
| `11 / 4` | `2.75`, true division |
| `11 // 4` | `2`, floor division |
| `-11 // 4` | `-3`, floor toward negative infinity, not toward zero |
| `11 % 4` | `3`, remainder |
| `2 ** 5` | `32`, exponentiation |
| `int("17")`, `float("1.5")` | Convert numeric text |
| `int(1.9)` | `1`, numeric truncation toward zero |
| `str(17)` | `"17"` |

Binary floats are approximate. `0.1 + 0.2 == 0.3` is false. Use integer cents
for the introductory budget task, not floats and repeated rounding.

## Strings And Console Input

```python
text = "Python"
text[0]                 # "P"
text[-1]                # "n"
text[1:4]               # "yth"; stop excluded
text.lower()            # returns a new string
"  hello  ".strip()     # "hello"
"a,b".split(",")        # ["a", "b"]
", ".join(["a", "b"])  # "a, b"
print(f"Hello {name}")
```

`input()` returns one line as **text**, without the trailing newline.
Use `int(input())` or `float(input())` for numeric input. Multiple input calls
read multiple lines. Do not print prompts in the exercise scripts: the tests
expect only the specified answer. Strings are immutable; `text[0] = "p"` is invalid.

## Decisions And Loops

```python
if name == "Ada":
    print("Recognized")
elif name == "":
    print("Missing name")
else:
    print("Another name")

for character in "hi":
    print(character)

response = ""
while response != "stop":
    response = input()
```

| Pattern | Remember |
| --- | --- |
| `range(4)` | 0, 1, 2, 3 |
| `range(2, 5)` | 2, 3, 4 |
| `range(5, 0, -2)` | 5, 3, 1 |
| `break` | Leave the innermost loop |
| `continue` | Skip to the next iteration |
| Counter | Counts accepted items; initialize before looping |
| Accumulator | Combines values over iterations; don't reset inside the loop |
| Sentinel | Stop marker, not an item to count or add |

Comparisons: `< <= > >= == !=`. Membership: `item in collection`.
`and` and `or` short-circuit and return operands, not necessarily booleans.
Falsy values include `False`, `None`, numeric zero and empty collections/strings.
Unlike JavaScript, an empty list is falsy. A nonempty string such as `"0"` is truthy.

## Collections

```python
colors = ["blue", "green"]       # list: ordered, mutable
point = (3, 8)                   # tuple: immutable sequence
single = (3,)                    # comma makes a one-element tuple
counts = {"blue": 2}             # dict: key -> value
unique = {"blue", "green"}       # set: unique hashable values
empty_set = set()                # {} is an empty dict

colors.append("red")
last = colors.pop()
first, second = point
counts.get("red", 0)             # default for missing key
for key, value in counts.items():
    print(key, value)
for index, color in enumerate(colors):
    print(index, color)
upper = [color.upper() for color in colors]
```

Slices use `[start:stop:step]`, with an excluded stop. A list slice makes a
shallow copy. `list.sort()` mutates and returns `None`; `sorted(items)` returns
a new sorted list. Dictionaries preserve insertion order; sets have no specified
iteration order and no integer indexing. Dictionary keys and set members must
be hashable; a list is not. A tuple is hashable only when its contents are.

`b = a` creates another reference, not a copy. `b = a.copy()` makes a shallow
copy of a list/dict/set; nested mutable objects can still be shared.
`from copy import deepcopy` provides an independent recursive copy for ordinary
nested collections. An immutable tuple can still contain a mutable list.

## Functions And Modules

```python
def welcome(person: str, punctuation: str = "!") -> str:
    return f"Welcome, {person}{punctuation}"

message = welcome("Ada", punctuation=".")
```

`return` gives the caller a value. `print` displays something; it is not a return
value. Falling off the end returns `None`. Type hints are not automatic runtime
type checks. Names assigned in a function are normally local.
Arguments bind parameter names to objects: mutation of a shared list can be
visible to the caller, but rebinding the parameter does not rebind the caller's name.
Defaults are evaluated once, at function definition: use `None` plus local
initialization instead of a mutable `[]` default when you need a fresh list.

`import math` gives `math.sqrt(...)`. `from math import sqrt` gives `sqrt(...)`.
Keep your own module names distinct from standard-library modules.
`if __name__ == "__main__":` guards script-only actions when a module is imported.

## Objects And Recursion

```python
class Label:
    def __init__(self, text: str):
        self.text = text

    def render(self) -> str:
        return f"[{self.text}]"
```

`self` names the instance for an instance method; `__init__` initializes it.
Instance attributes such as `self.text` belong to that instance. A class-level
mutable attribute may be shared accidentally by every instance. Composition
stores one object inside another; inheritance represents an appropriate subtype.
`==` may use `__eq__`; identity is still `is`. Equal hashable objects must have
equal hashes. Do not mutate equality-relevant state while an object is a dict key.

A recursive function needs a base case and a step toward it. Each unfinished
call has a stack frame. Trace arguments and pending work; do not assume Python
eliminates tail calls. There is a recursion-depth limit. An input may be invalid
for the mathematical function even though Python accepts its type.

## Tests And Debugging

```sh
python3 --version
python3 path/to/script.py
python3 -m unittest discover -s tests -p 'test_acceptance.py' -k test_03 -v
```

The `test_03` selector is for Fundamentals exercise 3 only. New projects do not
inherit that test mapping. Use their README verification instructions.
In `unittest.TestCase`, common assertions are `self.assertEqual(actual, expected)`,
`self.assertTrue(condition)` and `with self.assertRaises(ValueError): ...`.
Read tracebacks from the final error message to your relevant source line.
Test empty, boundary, ordinary and invalid cases **where the contract requires**.
`assert` is useful for development checks but can be disabled with `python -O`;
it is not a replacement for required external-input validation.

## Later, Not Required For Fundamentals

Iterators supply successive values; generators use `yield` to produce them lazily.
Decorators wrap or transform callables; `with` manages a resource's lifetime.
Special methods integrate objects with Python operations. Advanced typing,
packaging, profiling, concurrency and `async`/`await` are post-exam subjects unless
an earlier task genuinely requires them. Async is not automatic CPU parallelism.

## Official References

- [Python tutorial](https://docs.python.org/3/tutorial/)
- [Built-in functions](https://docs.python.org/3/library/functions.html)
- [Built-in types](https://docs.python.org/3/library/stdtypes.html)
- [Control flow and functions](https://docs.python.org/3/tutorial/controlflow.html)
- [Collections](https://docs.python.org/3/tutorial/datastructures.html)
- [Classes](https://docs.python.org/3/tutorial/classes.html)
- [unittest](https://docs.python.org/3/library/unittest.html)
