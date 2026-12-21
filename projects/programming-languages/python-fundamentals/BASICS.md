# Python Basics Before The Exercises

Python syntax for someone familiar with Java/JavaScript.
[Cheatsheet](../../../docs/curricula/python-cheatsheet.md).

## 1. Run One Small Program

Python executes the statements in a script from top to bottom. From this project
directory, `python3 src/variables.py` runs that file. You do not need a Java-style
`main` method or a class. A `#` starts a comment; it is not executed.

```python
# A separate example, not the study-block exercise.
pet_name = "Milo"
print(pet_name)
```

This prints `Milo`. `print()` displays a value and normally adds a newline.
The quotes mark a string literal in the source; they are not printed.

**Check yourself:** what would `print("pet_name")` display instead? Explain the
difference between a variable name and a quoted piece of text before moving on.

## 2. Variables, Types And Expressions

Assignment binds a name to an object. Python does not require `int`, `let` or
`const` before that name. Prefer meaningful `snake_case` names.

```python
points = 12             # int: an integer
fraction = 0.25         # float: an approximate floating-point number
is_open = True          # bool: True or False, with capitals
label = "Practice"      # str: a string
points = points + 2     # evaluate the right side, then rebind points
print(type(points))    # <class 'int'>
```

An **expression** calculates a value, such as `points + 2`. A **statement** does
something, such as assigning that value or printing it. `=` assigns; `==` compares.
Dynamic typing means names are not declared with fixed types. It does not mean
Python will happily add any two types: `"12" + 2` raises a `TypeError`.

Arithmetic: `+`, `-`, `*`, `/`, `//`, `%`, `**`. `/` performs true division,
`//` floor division, `%` remainder and `**` exponentiation. `^` is not exponentiation.
For example, `11 / 4` is `2.75`, `11 // 4` is `2`, `11 % 4` is `3`.
Parentheses make grouping explicit. Binary floats cannot represent every decimal
exactly: `0.1 + 0.2 == 0.3` is false. Use integer cents in the budget exercise.

**Check yourself:** predict `3 + 2 * 4` and `(3 + 2) * 4`. Say why they differ.
For exercise 1, identify the three given quantities before writing any expression.

## 3. Keyboard Input Is Text

`input()` waits for one line and returns a string without its final newline.
Convert the result when you need arithmetic:

```python
text = "14"
number = int(text)
measurement = float("2.75")
print(number + 1)
```

`int(input())` reads one integer line; `float(input())` reads one decimal line.
The nested call is evaluated inside out: input first, conversion second.
`int("2.75")` is invalid, whereas `int(2.75)` truncates the numeric value toward
zero. Do not rely on JavaScript-style implicit conversion or `parseInt` behavior.

For exercise scripts, do not add `input("Enter something: ")`: that prompt is
extra output and breaks the agreed test contract. When testing by hand, type one
value per line and press Enter. The test runner supplies those lines for you.
You need not learn exception handling yet; these exercises supply valid inputs.

**Check yourself:** why does `"4" + "5"` give a different result from `4 + 5`?

## 4. Boolean Expressions And Decisions

Comparisons produce `True` or `False`: `==`, `!=`, `<`, `<=`, `>` and `>=`.
Use `and`, `or`, `not`, not Java/JavaScript's `&&`, `||`, `!`.
`and` needs both conditions to hold; `or` needs at least one; `not` negates.
They short-circuit. With non-Boolean operands, `and`/`or` can return an operand;
for now combine explicit comparisons so your intent stays clear.

```python
door = "closed"
if door == "open":
    print("Please enter")
else:
    print("Please wait")
```

The colon introduces a block. Indent its statements by four spaces, consistently.
There are no braces. Use `elif` for another condition, and `else` for the remaining
case. An `if`/`elif`/`else` chain chooses at most one branch.

Do not use `bool(input())` for a 0/1 flag: both `"0"` and `"1"` are nonempty
strings and are truthy. Convert numeric text and compare it to the intended value.

**Check yourself:** write the four possible results of `left and right` on paper.
Which comparison decides what happens exactly at an age or temperature boundary?

## 5. For Loops And range

A `for` loop visits each item in an iterable. You can iterate over characters of
a string, without needing lists yet:

```python
for letter in "cat":
    print(letter)
```

This prints `c`, `a`, `t` on separate lines. `range(stop)` supplies integers from
0 up to, **not including**, stop. `range(start, stop, step)` allows another start
and step. `range(2, 5)` supplies 2, 3, 4; `range(0)` supplies no values.

An **accumulator** is a variable whose value you update as you go. A **counter**
counts items or events. Initialize them before the loop; resetting inside the
loop loses the previous work. `total += amount` means an update equivalent to
`total = total + amount` for the integers used here.

**Check yourself:** list the values of `range(1, 4)` without running it. For
exercise 5, make a table with columns: loop value, square, total before, total after.
Fill the table before implementing; do not jump directly to a formula.

## 6. While Loops And A Stop Signal

A `while` loop repeats while its condition is true, checking before every pass.

```python
word = ""
while word != "stop":
    word = input()
print("Finished")
```

This small example waits for a word. The loop can progress because `word` receives
new input. If the condition never becomes false, the loop never finishes; use
Ctrl+C in the terminal to interrupt a mistaken infinite loop.

A **sentinel** is a special value that means "stop", not ordinary data. In
exercises 7 and 8, -1 is the sentinel; zero is still valid data. First decide what
must be read, when termination is checked, and which values belong in the totals.
You choose and implement the loop structure yourself.

**Check yourself:** trace an immediate stop signal, then a valid value followed
by a stop signal. What must not be counted? What ensures another input is read?

## 7. Read Errors And Test Feedback

A traceback ends with the exception type and message. Look at the last frame in
your own script and its line number, not only the first line of the output.

| Symptom | First thing to check |
| --- | --- |
| `NameError` | Is the name defined earlier, with the same spelling/case? |
| `SyntaxError` | Missing colon, quotes or parentheses? |
| `IndentationError` | Are the block's spaces consistent? |
| `TypeError` | Are you combining text and numbers accidentally? |
| `ValueError` during conversion | Does the input text match the chosen conversion? |
| Program hangs | Does the while condition change, or is another input expected? |
| Correct-looking answer fails | Extra prompt, wrong capitalization, wrong line count or boundary? |

From the project directory, select just the exercise you are working on:

```sh
python3 -m unittest discover -s tests -p 'test_acceptance.py' -k test_01 -v
```

Change `test_01` to `test_02`, etc. A failing test is information, not a judgment.
Explain expected versus actual output, change your own code, then test again.
Do not replace an exercise by the expected answer printed as a constant.
