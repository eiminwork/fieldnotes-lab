# Introductory Python Exercises

Read [Python basics](../BASICS.md) first. Keep the
[cheatsheet](../../../../docs/curricula/python-cheatsheet.md) open while learning.
You are not expected to invent unfamiliar syntax. Each **Learn first** section
explains the tool you need; the task is then yours to implement. Only the later
recall variation is deliberately without help. Existing scripts need not be reset.

## Shared Contract

Each filename below is relative to `src/`. Scripts run with Python 3, read one
value per input line using standard input, and write only the requested results
to standard output. Do not print prompts or labels. End output with a newline.
Numeric output in exercise 2 may use ordinary floating-point formatting; other
numeric results are integers. Capitalization of textual results matters.
All inputs satisfy the stated domains; input validation/retry loops are not
required. No external packages, solutions, hidden interfaces or course tests
are assumed. Use the specified control-flow construct even if a shortcut exists;
acceptance tests alone cannot check this learning constraint.

## 1. Variables And Expressions

### Learn First

Assignment gives a name to a value: `pet_name = "Milo"` binds a string to a name.
For a number you can write `points = 12`, then refer to `points` in an expression.
`points + 2` calculates a value; `print(points)` displays the named value. No
`let`, type declaration, semicolon, class or `main()` is needed. Use descriptive
`snake_case` names. Read Basics sections 1-2, then predict the small examples there.

### Your Task

File: `variables.py`. No input. A study block has 25 focus minutes followed by
5 break minutes. There are 3 blocks, each including its break. Assign these
three values to descriptively named variables and calculate the total duration.
Print the integer total on one line. Avoid hard-coding the final result.

There is **no keyboard input** for this exercise. Put the three supplied quantities
in named variables, decide what one complete block contains, and express the
total in terms of those names. The output must be just one number, not a sentence
or the variable names. You are practising assignment and expressions, not loops.

Before running, predict the value and explain how assigning a new value differs
from declaring a typed Java variable. Try changing a value locally, then restore
the exercise contract before testing. Test selector: `test_01`.

Recall: without looking back, calculate total travel minutes for four journeys,
each with 18 riding minutes and 7 waiting minutes. Explain each expression.

## 2. Numeric Calculations And Conversions

### Learn First

`input()` reads one line as text. `float("2.75")` converts decimal text to a
number, whereas `int("14")` converts integer text. `float(input())` reads then
converts; the inside call happens first. `/` is true division; `//` is floor
division and is not appropriate for a fractional measurement. Read Basics section 3.

### Your Task

File: `temperature.py`. Read one Celsius value as a decimal number in [-100, 100].
Compute Fahrenheit using the mathematical relation F = C * 9 / 5 + 32.
Print only the resulting number. Understand why `input()` needs conversion and
how `/` differs from `//`. Cases include fractional, zero and negative values.
Test selector: `test_02`.

Example input is one line, `0`; its output is one numeric line, `32.0` (or `32`).
Do not print a unit, formula or prompt. Use the supplied mathematical relation
as an expression after conversion. The exercise tests numeric conversion and
arithmetic, not memorization of a temperature formula.

Recall: read a nonnegative decimal number of hours and print the equivalent
minutes. Explain precision limitations; do not claim exact decimal arithmetic.

## 3. Boolean Logic

### Learn First

`score >= 10` is a comparison with a Boolean result. Python spells the logical
operators `and`, `or`, `not`; the literals are `True` and `False`. `or` means at
least one condition holds, including when both do. `=` assigns; `==` compares.
A flag is an encoded yes/no value: you must interpret what 0 and 1 mean rather
than convert their nonempty text directly with `bool()`. Read Basics section 4.

### Your Task

File: `permission.py`. Read an integer age (0..120), then a guardian-permission
flag (0 or 1). Access is allowed if the age is at least 18 OR the flag is 1.
Compute a Boolean expression and print `True` or `False`. Reason about the
boundary at 18 and remember that the string `"0"` is not the Boolean `False`.
Test selector: `test_03`.

Example input lines `17` then `0` mean age 17 and no permission; output `False`.
Read two separate lines, not one space-separated sentence. Before coding, make
a table for below/at the age boundary and permission absent/present. This task
asks for a Boolean expression; a long chain of branches is not necessary.

Recall: read attendance (0..100) and a submitted-work flag (0 or 1). Print whether
attendance is at least 80 AND the work is submitted. Draw its truth table first.

## 4. Conditional Statements

### Learn First

Use `if condition:` followed by an indented block. `elif another_condition:`
checks another case only if earlier cases failed; `else:` covers what remains.
There are no braces. Four spaces form the normal indentation. For example,
checking whether a door's text is `"open"` chooses which message to display in
the Basics section 4 example. A branch decides **which** action runs.

### Your Task

File: `sign.py`. Read an integer in [-1000000, 1000000]. Using `if`/`elif`/`else`,
print exactly `negative`, `zero` or `positive` on one line. Trace all branches
and explain why they are mutually exclusive. Test selector: `test_04`.

Input `-9` gives output `negative`. Output is exactly one lowercase word, not
`"negative"` with quote characters. Decide how to distinguish all three cases;
check that zero does not accidentally enter a positive or negative case.

Recall: classify an integer temperature as `freezing` below 0, `cool` from 0
through 14, or `warm` from 15 upwards. Test the boundaries on paper.

## 5. For Loops And range

### Learn First

`for letter in "cat":` visits three characters. `for` can also visit the integers
from `range(start, stop)`, where the stop is excluded: `range(2, 5)` supplies
2, 3, 4. An accumulator holds a result so far. Initialize it before the loop,
update it inside, then inspect/print it afterwards. Read Basics section 5.

### Your Task

File: `squares.py`. Read integer n (0..1000). Use a `for` loop and `range()` to
accumulate the squares of all integers from 1 through n inclusive. Print the
integer sum. For n = 0 the sum is 0. Do not replace the loop with a formula,
comprehension or `sum()`. Explain the initial accumulator and exclusive stop.
Test selector: `test_05`.

For input `2`, the mathematical terms are 1 squared and 2 squared, so output `5`.
A square is a number multiplied by itself, or exponentiation with `** 2`; `^`
does something else in Python. First trace the total after each term. Print only
the final total, not every intermediate value. Check the no-iteration case n = 0.

Recall: use a loop to accumulate twice each integer from 1 through n. Trace
n = 0 and n = 3 without executing. Explain how many iterations occur.

## 6. While Loops And Termination

### Learn First

`while condition:` checks before every iteration and repeats while true. Unlike
`for ... in range(...)`, you control the state changes yourself. A loop might
make no iterations at all. Read Basics section 6 and explain how new input lets
its word-reading example stop. Your countdown uses changing numeric state instead.

### Your Task

File: `countdown.py`. Read integer n (0..1000). Use a `while` loop to print n
down to 1, one integer per line; then print `Go`. With n = 0, print only `Go`.
Explain which quantity changes on every iteration and prevents an infinite loop.
Test selector: `test_06`.

Input `2` gives three output lines: `2`, then `1`, then `Go`. The final word is
outside the repeated countdown action, and it appears even when n = 0. On paper,
identify the state before an iteration, what is printed, and what changes next.

Recall: start at a positive integer and repeatedly subtract 2 while it remains
positive, printing each value before subtraction. Trace both an odd and even start.

## 7. Counting And Accumulation

### Learn First

A counter records how many accepted items you have seen; a total accumulates
their values. They are different quantities. A sentinel is a stop marker, not
a data item. The input has no declared count: you keep reading until that marker.
Read Basics sections 5-6. Separate "did I receive the marker?" from "what should
I record about this data value?" in your paper trace before choosing loop syntax.

### Your Task

File: `readings.py`. Read nonnegative integer readings (each 0..1000000) until
the sentinel -1. There are at most 1000 readings; -1 is always supplied.
Print the number of readings, then their sum, each on its own line. Do not count
or add the sentinel. An immediate -1 produces count 0 and sum 0. A reading of
zero still counts. Process inputs as they arrive, without storing a collection.
Test selector: `test_07`.

Input lines `4`, `0`, `7`, `-1` produce two output lines: `3` and `11`.
There are three readings, despite one contributing nothing to the sum. The -1
does not contribute to either result. Do not compute an average or store all
readings: the goal is to maintain two pieces of running state.

Recall: using the same domain and sentinel, count only the strictly positive
readings and total only those readings. Explain how zero changes the result.

## 8. Combined Task: Study Supplies Budget

### Learn First

This combines tools you already practised, not a new language feature. A budget
is the available amount; a total is what was spent; remaining money may be
negative. An integer number of cents avoids binary float rounding here. Read
the contract carefully: **count every purchase**, even free purchases and purchases
that go over budget. You are reporting spending, not rejecting purchases.

### Your Task

File: `budget.py`. Read a nonnegative integer budget in cents (0..1000000),
followed by nonnegative purchase amounts (each 0..1000000), ending with -1.
There are at most 1000 purchases. Count every purchase, including zero-cost
purchases, and total every amount even if it exceeds the budget. Do not include
the sentinel. Print four lines: purchase count, total cents, budget minus total
(which may be negative), then `within` if total <= budget or `over` otherwise.
An empty purchase sequence is within budget, including a zero budget.
Use named variables, a loop and a conditional. Do not use floats for money.
Test selector: `test_08`.

Example input lines are `500`, `200`, `400`, `-1`. The first line is the budget;
the next two are purchases; the last is a marker. Output lines are `2`, `600`,
`-100`, `over`. Before implementing, name the four reported quantities and trace
an exact-budget case and an empty sequence. Build on your own earlier reasoning,
not by trying to guess a brand-new technique.

Recall / independent exam-style variation: a reading challenge starts with an
integer page target, followed by daily nonnegative page counts terminated by -1.
Without references, write a fresh script reporting days logged, total pages and
`reached` or `not-yet`. Count zero-page days. First state its contract, trace
an empty log and an exact-target log, and explain termination and iteration count.
After the unaided attempt, record what worked and what still needed help.
