# Advanced Python Basics

Post-exam material. Prerequisites: [OOP](../python-object-oriented-programming/README.md)
and [Testing](../python-testing-and-debugging/README.md).

## Lesson: Iteration And Lazy Values

An iterable can provide an iterator. `iter(items)` asks for one; `next(iterator)`
gets the next value or raises `StopIteration` when exhausted. A list is reusable
as an iterable; a particular iterator may already be consumed. A generator
function contains `yield`, suspending and later resuming its execution instead
of constructing all results immediately.

```python
letters = iter("ab")
print(next(letters))    # a
print(next(letters))    # b
```

**Predict:** what does one more `next(letters)` do? Why does storing an iterator
not automatically store all the values it might produce?

## Lesson: Decorators And Context Managers

A decorator transforms a function when it is defined; `@decorator` is the
convenient spelling for applying that transformation. Wrappers often forward
`*args`/`**kwargs`; `functools.wraps` preserves useful function metadata. A closure
can retain state, but its lifetime and ownership still need a clear contract.

A context manager defines setup/cleanup around `with`. `__enter__` and `__exit__`
form the protocol; `contextlib.contextmanager` supports a generator-based form.
Cleanup should occur even when the body raises. Do not accidentally suppress an
exception that should propagate. Begin with in-memory resources, not private files.

## Lesson: Object Protocols And Typing

Special methods such as `__len__`, `__iter__` and `__repr__` let Python's built-in
operations work with your objects. Implement a protocol's real semantics, not a
method merely because its name looks convenient. `__repr__` should help debugging.
Advanced type hints include unions, type variables, generics and structural
`Protocol`s. They help tools describe interfaces; they are not automatic runtime
validation or proof of correctness. Study a checker only when the project needs one.

## Lesson: Packaging And Profiling

An importable module is not automatically a distributable package. A package can
group modules; modern packaging metadata lives in `pyproject.toml`. Distribution
names and import names are not always identical. Packaging is a later standalone
learning step; this preparation adds no build system or publishing workflow.

Measure before optimizing. `timeit` repeats a focused operation; `cProfile` helps
locate where a program spends time. State Python version, input size and what was
measured. One noisy timing is not a complexity proof or a guaranteed speedup.

## Lesson: Concurrency Is Not One Feature

Concurrency manages overlapping tasks; parallelism executes work simultaneously.
Threads, processes and asynchronous tasks have different costs and sharing rules.
Threaded CPU parallelism depends on the interpreter/build and workload; do not
assume all Python executions have identical GIL behavior. Processes have separate
memory and communication costs. `async def` creates a coroutine function;
calling it alone does not run its body to completion. `await` can let other tasks
progress while waiting; blocking work inside an async function can still stall it.
Cancellation, cleanup and task failures need explicit reasoning.

## References

- [Iterator types](https://docs.python.org/3/library/stdtypes.html#iterator-types) and [generators](https://docs.python.org/3/tutorial/classes.html#generators).
- [functools](https://docs.python.org/3/library/functools.html) and [contextlib](https://docs.python.org/3/library/contextlib.html).
- [Data model](https://docs.python.org/3/reference/datamodel.html), [typing](https://docs.python.org/3/library/typing.html).
- [Official packaging tutorial](https://packaging.python.org/en/latest/tutorials/packaging-projects/).
- [timeit](https://docs.python.org/3/library/timeit.html), [profiling](https://docs.python.org/3/library/profile.html).
- [concurrent.futures](https://docs.python.org/3/library/concurrent.futures.html), [asyncio](https://docs.python.org/3/library/asyncio.html).
