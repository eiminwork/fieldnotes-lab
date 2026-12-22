# Python Object-Oriented Programming Exercises

Read the [basics](../BASICS.md) first, especially the Label example.

## Shared Contract

Each filename below is relative to `src/`. Modules define the specified classes
without top-level input or printing. All examples are original manual checks,
not official or supplied automated tests. Inputs satisfy stated types/domains.
Use the lesson while implementing; close references for the later recall task.

## 1. Independent Study Cards

File: `study_card.py`. Define `StudyCard(title: str)`. Each instance has its own
`title` and `done` attributes; `done` initially equals `False`. `mark_done()` sets
that instance's `done` to `True` and returns `None`. `describe()` returns
`"TODO: <title>"` or `"DONE: <title>"` according to its current state.
An empty title is allowed and preserved; do not strip or change supplied text.

For two separately constructed cards, marking the first done must not complete
the second. An alias of the first must observe its change. For title `"Loops"`,
the descriptions are `"TODO: Loops"` before and `"DONE: Loops"` after. Draw the
two instances and the alias, identifying which attributes belong to which object.

Recall: model a different small object with one Boolean state change and explain
why an instance attribute belongs in initialization rather than a shared class field.

## 2. A Plan Has Cards

File: `study_plan.py`. Import your own `StudyCard`. Define `StudyPlan()` with an
initially empty per-instance collection. `add(card: StudyCard) -> None` stores
the supplied reference, not a copy. `first_pending() -> StudyCard | None` returns
the earliest added card whose `done` is false, or `None` if no such card exists.
Do not remove cards just because they are completed. Repeated references are allowed.

Manual checks: an empty plan returns `None`; adding cards A then B returns A;
marking A done through the caller's reference makes the same plan return B.
Two plans must not accidentally share one internal list.

Also define `ReviewCard(StudyCard)` in this module. It initializes its base state
and overrides `describe()` to prefix the base description with `"REVIEW "`.
Thus a fresh title `"Trees"` describes as `"REVIEW TODO: Trees"`. Discuss why
ReviewCard is a kind of card, while a plan is not a kind of card.

Recall: independently design another has-a relationship, state its reference
ownership policy and distinguish the empty result from a valid object.

## 3. Equal Values, Different Instances

File: `course_key.py`. Define `CourseKey(code: str)` with value equality determined
by exactly the supplied code string, case-sensitive. Support dictionary/set use
with an appropriate `__hash__` consistent with that equality. For comparison with
unrelated types, follow the `NotImplemented` protocol explained in the lesson.
You do not need to enforce immutability in this exercise; document and obey the
rule that `code` must not change while an instance is used as a key.

Two separate `CourseKey("ALGORITHMS")` instances must compare equal while not being
identical. Their hashes must be equal. A set of those two keys has one member;
a dictionary value stored with the first can be retrieved with the second.
`CourseKey("algorithms")` must not compare equal to the uppercase one. Do not test that
unequal values always have different hashes: collisions are permitted.

Recall: explain the equality/hash rule without this implementation, then model a
different value object. Distinguish "hashable", "immutable" and "same object".
