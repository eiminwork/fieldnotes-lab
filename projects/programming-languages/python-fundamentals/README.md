<img src="../../../assets/readme/programming-languages.svg" alt="Fieldnotes Lab / Programming Languages: foundations, one language at a time" width="600">

<p><sub><a href="../../../README.md">Fieldnotes Lab</a> / <a href="../">Programming Languages</a> / Project notes</sub></p>

# Python Fundamentals

## Learning Objective

Write and explain small Python programs independently using variables, expressions,
conversions, comparisons, decisions, loops and console input/output. This is
supplemental Python preparation, not an official HOGENT exercise submission.
Status is **In progress**, not evidence of mastery. No solutions are supplied.

## Prerequisites

Prior Java/JavaScript experience is useful; no Python experience, functions,
collections, third-party packages or virtual environment are required.
The `programming-languages` category, originally prepared in `5ea8316`, is included
in the local integration. Project branch: `programming-languages/python-fundamentals`.
The curriculum and starter were published through PR #10; no exercise mastery is claimed.

## References And Concepts

- [Complete curriculum](../../../docs/curricula/python-and-ccsa.md).
- [Python tutorial](https://docs.python.org/3/tutorial/), sections 3 (informal introduction), 4.1-4.3 (control flow and `range`) and 7.1 (output formatting). Use the built-in `input`, `int` and `float` documentation when needed.
- CCSA, Stijn Lievens, HOGENT, edition 10 September 2026: preparatory Python skills for Chapter 1, not a claim that these are course-prescribed exercises. Official practical repositories/interfaces are not yet available.
- Variables bind names to objects; dynamic typing, integers, floats, booleans, strings, arithmetic operators, comparisons and conversions.
- `if`/`elif`/`else`, indentation, `for`, `while`, `range`, counting and accumulation.

## Independent Exercises

Start with [exercise 1](exercises/INTRO.md). Create its named script in `src/`.
Only `src/.gitkeep` exists initially. Work through all eight exercises in order.
Predict output before running; compare Python behavior with Java/JavaScript.
Use the [notes area](notes/README.md) for your own explanations and traces.

Every exercise uses four activities:

1. **Understand:** explain the concept and manually predict at least two cases.
2. **Implement:** write it yourself. Mentor may give progressive conceptual hints, not a completed solution.
3. **Verify:** run the selected acceptance test, investigate failures, add an original edge case and explain the execution.
4. **Recall:** complete a fresh variation without AI, documentation or your previous implementation, then record what you actually reproduced.

## Run And Verify

From this project directory, with Python 3 on PATH:

```sh
python3 src/variables.py
python3 -m unittest discover -s tests -p 'test_acceptance.py' -k test_01 -v
python3 -m unittest discover -s tests -p 'test_acceptance.py' -v
```

The first command works only after you create the script. Tests intentionally fail
with an explicit missing-script message until you implement each exercise.
The selected test avoids failures from future exercises; the full suite checks
all eight. Test success is evidence for these cases, not proof or mastery.
Tests are original behavioral contracts, not official course tests.

## Fieldnotes AI 0.2.0

Open the **repository root** in trusted desktop VS Code, not this project folder
alone. See the [companion setup instructions](../../applications/fieldnotes-ai/README.md).
The dedicated Python development worktree remains on its project branch; an
integration checkout has a different branch. Inspect mismatches rather than
forcing a switch or discarding work.

1. Open Fieldnotes AI's **Home & Laboratory**, then **Fieldnotes: Refresh Laboratory**.
2. Expand **Programming Languages**, click **Python Fundamentals** to activate it, or use **Fieldnotes: Select Development Project**. The expected project branch is `programming-languages/python-fundamentals`; check the actual branch too.
3. That branch may already be assigned to its dedicated development worktree. Do not force a switch from another checkout. If a mismatch appears, inspect **Fieldnotes: Git Diagnostics (Output Channel)** before explicitly continuing on a review branch or using the development worktree.
4. Use **Fieldnotes: Start or Continue Learning** to discover the eight exercises and restore the active objective. Manual **Start Study or Development Session** remains available. Select **Mentor**, or use **Fieldnotes: Select Assistance Mode** afterwards.
5. Open `exercises/INTRO.md`, create `src/variables.py`, predict the result, and implement independently. Use **Fieldnotes: Open Mentor** for conceptual hints. Selected-code hint actions require a saved file and nonempty selection.
6. Configure **Fieldnotes: Configure or Run Tests** with executable `python3` and the JSON argument array below. Check the preview directory is this project and explicitly approve. Then use **Fieldnotes: Run Tests**; inspect **Fieldnotes: Last Test Outcome**. For later exercises replace `test_01` with `test_02`, etc.; remove `-k` and its value for the whole suite.
7. Use **Fieldnotes: Finish Session**, then **Prepare Journal Draft**. Review the exact draft before **Approve And Append**. For this category the extension appends to `docs/LEARNING.md`, not `research/LOG.md`; both are provided, with distinct roles.
8. Use **Fieldnotes: Enter Exam Practice** and attempt the recall task without external help in a fresh file. Record assistance honestly and switch explicitly out of Exam practice only after the attempt.

```json
["-m", "unittest", "discover", "-s", "tests", "-p", "test_acceptance.py", "-k", "test_01", "-v"]
```

In 0.2.0, **Run Exercise Tests** proposes an exercise-specific command from the
explicit selector and test definition, requiring separate approval per exercise.
Progress records are not a claim of mastery. Mentor requires your own provider
connection, model selection and context approval. No live provider request or
real student session is established by deterministic development-host tests.
Without it, follow the same four activities manually, run the terminal command
above, and write a dated entry in `research/LOG.md` yourself. Do not export private
session/provider records into this public project.

## Mastery Criteria

- Explain types, conversion, `/` versus `//`, remainder, truth values and `range` boundaries in your own words.
- Trace both loop forms, show accumulator state and explain why each loop terminates.
- Explain zero, negative and boundary cases covered by each contract; distinguish specified inputs from invalid-input behavior not requested.
- Solve an unfamiliar combined task without references or assistance and justify its correctness; record gaps rather than declaring success from green tests.
- Revisit an independent variation in a later session. No concept is currently marked mastered.

## Ownership And Privacy

Original eligible contributions follow the root [All Rights Reserved policy](../../../LICENSE).
AI assisted this project's preparation, exercise statements and test scaffolding;
no exclusive ownership is asserted over generated material where unestablished.
No course PDF, copied exercise solutions or instructor tests are included.
Course materials remain with their respective rights holders and must stay private.
