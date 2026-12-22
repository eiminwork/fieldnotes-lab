# Python

[Cheatsheet](python-cheatsheet.md) | [algorithm roadmap](python-and-algorithms.md)

Study in this order. Each project has basics, exercises, source and tests.

1. [Fundamentals](../../projects/programming-languages/python-fundamentals/README.md): variables, types, input/output, conditions and loops.
2. [Collections](../../projects/programming-languages/python-collections/README.md): lists, tuples, dictionaries, sets and copying.
3. [Functions](../../projects/programming-languages/python-functions/README.md): parameters, returns, scope and modules.
4. [Object-Oriented Programming](../../projects/programming-languages/python-object-oriented-programming/README.md): classes, references, composition, inheritance and equality.
5. [Recursion](../../projects/programming-languages/python-recursion/README.md): base cases, calls, tracing and complexity.
6. [Testing and Debugging](../../projects/programming-languages/python-testing-and-debugging/README.md): assertions, unittest, edge cases and tracebacks.
7. [Advanced](../../projects/programming-languages/python-advanced/README.md): iterators, generators, decorators, context managers and concurrency. Post-exam.

From a project directory, test one exercise:

```sh
python3 -m unittest discover -s tests -p 'test_acceptance.py' -k test_01 -v
```

Change `test_01` to the exercise number, or remove `-k test_01` for all tests.
