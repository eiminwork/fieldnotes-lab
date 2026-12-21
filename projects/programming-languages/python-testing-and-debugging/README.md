# Python Testing And Debugging

[Basics](BASICS.md) | [Exercises](exercises/INTRO.md) | [Cheatsheet](../../../docs/curricula/python-cheatsheet.md)

Write modules in `src/` and your own tests in `tests/`. Run the supplied checks:

```sh
python3 -m unittest discover -s tests -p 'test_acceptance.py' -k test_01 -v
```

Use `test_02` or `test_03` for other exercises. Remove `-k test_01` to run all supplied checks.
