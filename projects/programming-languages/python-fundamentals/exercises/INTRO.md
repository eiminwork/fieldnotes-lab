# Introductory Python Exercises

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

For **every exercise**: Understand by tracing two cases; Implement independently;
Verify with the selected test and a new edge case; Recall with the fresh task
without AI/docs/prior code. Record evidence and assistance in `research/LOG.md`.
Hints should progress from a conceptual question to a smaller subproblem, not
provide the finished code. Stop hint escalation when you can proceed yourself.

## 1. Variables And Expressions

File: `variables.py`. No input. A study block has 25 focus minutes followed by
5 break minutes. There are 3 blocks, each including its break. Assign these
three values to descriptively named variables and calculate the total duration.
Print the integer total on one line. Avoid hard-coding the final result.

Before running, predict the value and explain how assigning a new value differs
from declaring a typed Java variable. Try changing a value locally, then restore
the exercise contract before testing. Test selector: `test_01`.

Recall: without looking back, calculate total travel minutes for four journeys,
each with 18 riding minutes and 7 waiting minutes. Explain each expression.

## 2. Numeric Calculations And Conversions

File: `temperature.py`. Read one Celsius value as a decimal number in [-100, 100].
Compute Fahrenheit using the mathematical relation F = C * 9 / 5 + 32.
Print only the resulting number. Understand why `input()` needs conversion and
how `/` differs from `//`. Cases include fractional, zero and negative values.
Test selector: `test_02`.

Recall: read a nonnegative decimal number of hours and print the equivalent
minutes. Explain precision limitations; do not claim exact decimal arithmetic.

## 3. Boolean Logic

File: `permission.py`. Read an integer age (0..120), then a guardian-permission
flag (0 or 1). Access is allowed if the age is at least 18 OR the flag is 1.
Compute a Boolean expression and print `True` or `False`. Reason about the
boundary at 18 and remember that the string `"0"` is not the Boolean `False`.
Test selector: `test_03`.

Recall: read attendance (0..100) and a submitted-work flag (0 or 1). Print whether
attendance is at least 80 AND the work is submitted. Draw its truth table first.

## 4. Conditional Statements

File: `sign.py`. Read an integer in [-1000000, 1000000]. Using `if`/`elif`/`else`,
print exactly `negative`, `zero` or `positive` on one line. Trace all branches
and explain why they are mutually exclusive. Test selector: `test_04`.

Recall: classify an integer temperature as `freezing` below 0, `cool` from 0
through 14, or `warm` from 15 upwards. Test the boundaries on paper.

## 5. For Loops And range

File: `squares.py`. Read integer n (0..1000). Use a `for` loop and `range()` to
accumulate the squares of all integers from 1 through n inclusive. Print the
integer sum. For n = 0 the sum is 0. Do not replace the loop with a formula,
comprehension or `sum()`. Explain the initial accumulator and exclusive stop.
Test selector: `test_05`.

Recall: use a loop to accumulate twice each integer from 1 through n. Trace
n = 0 and n = 3 without executing. Explain how many iterations occur.

## 6. While Loops And Termination

File: `countdown.py`. Read integer n (0..1000). Use a `while` loop to print n
down to 1, one integer per line; then print `Go`. With n = 0, print only `Go`.
Explain which quantity changes on every iteration and prevents an infinite loop.
Test selector: `test_06`.

Recall: start at a positive integer and repeatedly subtract 2 while it remains
positive, printing each value before subtraction. Trace both an odd and even start.

## 7. Counting And Accumulation

File: `readings.py`. Read nonnegative integer readings (each 0..1000000) until
the sentinel -1. There are at most 1000 readings; -1 is always supplied.
Print the number of readings, then their sum, each on its own line. Do not count
or add the sentinel. An immediate -1 produces count 0 and sum 0. A reading of
zero still counts. Process inputs as they arrive, without storing a collection.
Test selector: `test_07`.

Recall: using the same domain and sentinel, count only the strictly positive
readings and total only those readings. Explain how zero changes the result.

## 8. Combined Task: Study Supplies Budget

File: `budget.py`. Read a nonnegative integer budget in cents (0..1000000),
followed by nonnegative purchase amounts (each 0..1000000), ending with -1.
There are at most 1000 purchases. Count every purchase, including zero-cost
purchases, and total every amount even if it exceeds the budget. Do not include
the sentinel. Print four lines: purchase count, total cents, budget minus total
(which may be negative), then `within` if total <= budget or `over` otherwise.
An empty purchase sequence is within budget, including a zero budget.
Use named variables, a loop and a conditional. Do not use floats for money.
Test selector: `test_08`.

Recall / independent exam-style variation: a reading challenge starts with an
integer page target, followed by daily nonnegative page counts terminated by -1.
Without references, write a fresh script reporting days logged, total pages and
`reached` or `not-yet`. Count zero-page days. First state its contract, trace
an empty log and an exact-target log, and explain termination and iteration count.
After the unaided attempt, record what worked and what still needed help.
