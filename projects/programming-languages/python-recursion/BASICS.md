# Python Recursion Basics

Prerequisites: [Functions](../python-functions/README.md) and Collections.

## Lesson: A Function Can Call Itself

```python
def announce(times: int) -> None:
    if times <= 0:
        return
    print("Hello")
    announce(times - 1)
```

This is a tiny teaching example, not one of the assigned mathematical functions.
With 2, it prints twice; with 0, not at all. The **base case** returns without
another recursive call. The recursive step uses a smaller argument. Both are
needed: a base case that can never be reached does not prevent infinite recursion.

## Lesson: The Call Stack

Each unfinished call has its own parameters/local variables in a stack frame.
For `announce(2)`, draw frames with arguments 2, 1, 0. The call with 0 returns,
then the suspended calls finish in reverse order. A value-returning function
can have arithmetic or other work waiting until its smaller call returns.
Calling a function is not itself the same as returning that function's result.

Make a trace table: argument, base-case decision, next call, pending work,
returned value. For a recurrence such as "a larger result depends on a smaller
result", first define the smallest result mathematically; only then translate
that definition to code. Do not start by copying a recursive formula without
checking its domain.

## Lesson: Recursive Collection Processing

An empty collection is often a base case. A step can process one item and recurse
on the rest. Decide which part becomes strictly smaller. Python list slices copy
the outer list, so repeatedly slicing can add substantial time and memory.
An index-based helper can avoid that copying, but requires a clear index invariant.
Either approach can be studied if its actual costs are explained honestly.

Python does not guarantee tail-call elimination; even a tail-recursive function
uses stack space. Its finite recursion limit is not something to raise blindly.
The exercises deliberately use small inputs. Compare iterative and recursive
versions in your explanation rather than assuming recursion is always faster.

**Check yourself:** what if `announce` used the same `times` on every call?
What if the base case were accidentally placed after that recursive call?

Reference: [Python execution model](https://docs.python.org/3/reference/executionmodel.html).
