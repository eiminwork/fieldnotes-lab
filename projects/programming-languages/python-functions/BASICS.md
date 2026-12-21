# Python Functions Basics

Prerequisites: [Fundamentals](../python-fundamentals/README.md) and
[Collections](../python-collections/README.md).

## Lesson: A Function Returns A Result

```python
def welcome(person: str, punctuation: str = "!") -> str:
    return f"Welcome, {person}{punctuation}"

message = welcome("Ada", punctuation=".")
print(message)
```

`def` creates a function. `person` and `punctuation` are parameters; the values
at the call are arguments. A keyword argument names its parameter explicitly.
The colon/indentation define the body. `return` ends that call and hands a value
to the caller. `print` displays text instead. A function without an executed
`return value` returns `None`. Type hints describe intended types but do not
automatically enforce them at runtime.

**Predict first:** if the final `print` is removed, does merely assigning the
returned string display anything? Why is printing inside every helper inconvenient
when a caller needs to compare or reuse its result?

## Lesson: Scope And Shared Objects

Names assigned inside a function are normally local. A parameter is a local name
bound to the passed object. Mutating a passed list can affect its caller; rebinding
the parameter to another list does not rebind the caller's name. This is not
"Python passes every variable by reference" in the sense of replacing a caller's
variable slot. Draw the object and the two names, as in Collections.

Default argument expressions are evaluated once, when `def` executes. A mutable
default such as `items=[]` is consequently shared between calls that omit it.
When you want fresh state, use a `None` default and initialize a list inside the
call. Do not apply that rule mechanically to an intentionally shared data store;
define the function's ownership contract first.

## Lesson: Modules And The Standard Library

One `.py` file is a module. `import math` gives access to `math.sqrt(...)`;
`from math import sqrt` imports that name directly. Your own module might be
`text_tools.py`; do not name it `math.py`, `random.py` or `unittest.py`, which can
shadow a standard-library module.

Top-level statements run when a module is first imported. Keep reusable function
definitions importable without prompting or printing. Put script-only actions
under `if __name__ == "__main__":` when a module also needs a CLI demonstration.
Learn one standard-library function by reading its documented input/result, not
by assuming that Java/JavaScript's similarly named API behaves identically.

References: [Functions](https://docs.python.org/3/tutorial/controlflow.html),
[modules](https://docs.python.org/3/tutorial/modules.html).
