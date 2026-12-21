# Python Collections Exercises

Read the [basics](../BASICS.md) first.

## Shared Contract

Each filename below is relative to `src/`. Use the given fixed sample data, so
no keyboard input is needed. Display the results described below; printed Python
list/dict representations are acceptable. Empty sequences and exact comparisons
are explicitly covered. Acceptance tests are in `tests/test_acceptance.py`; the checks
are original behavioral examples, not official course tests.

## 1. A Reading Shelf

Test selector: `test_01`. Print the four requested results first, one per line,
without labels. Any optional demonstration output comes after those four lines.

File: `reading_shelf.py`. Represent a reading shelf using a list. Start with
`["Maps", "Trees", "Graphs", "Logic"]`. Display its first item, last item, and
the slice containing the two middle items, each on a separate line. Then append
`"Python"` and display the resulting list. Leave the starting data unchanged in
your notes so you can explain each step separately.

Expected observations: first `Maps`, last `Logic`, middle `['Trees', 'Graphs']`;
the final list has five items with `Python` last. Try an empty list separately:
explain why the original first/last operations are undefined for it, rather than
inventing a value. Construct a two-element tuple for one book's title and page
count and unpack it; explain why this group can be a tuple instead of a list.

Recall: without this code, create a different list and show its last two items
using a slice. Explain what happens when it contains fewer than two items.

## 2. A Contact Index

Test selector: `test_02`. Print the dictionary first and sorted unique-name list
second, one Python representation per line, without labels. Further checks follow.

File: `contact_index.py`. Given `["Ada", "Bo", "Ada", "Cy", "Bo", "Ada"]`, build
a dictionary mapping each name to its frequency and a set of unique names. Use
a loop first. Display the dictionary and the unique names sorted alphabetically.
Repeat with an empty input list in a separate manual check.

Expected data: `Ada` maps to 3, `Bo` to 2, `Cy` to 1; sorted unique names are
`['Ada', 'Bo', 'Cy']`. Empty input produces an empty dictionary and an empty
sorted list. Explain the difference between looking up a name and indexing a list.
Then use a comprehension to create a list of the names whose counts exceed one.
Keep its order explicit: alphabetical. Do not change the original counts.

Recall: index a different list of course labels, then produce a set intersection
with a second set of labels. Explain why duplicates do not survive in a set.

## 3. Shared Or Independent?

Test selector: `test_03`. After the inner mutation, print original, alias, shallow
copy and deep copy in that order, one Python representation per line, without labels.
Perform later experiments after those four lines. Diagrams/identity reasoning
are reviewed manually, not inferred from equal-looking printed values.

File: `copy_lab.py`. Create the nested list `[["draft"], ["review"]]` and give
it an alias, a shallow copy and a deep copy. Before any mutation, draw which
outer/inner lists are shared. Append a label to the first inner list through
the shallow copy. Display all four views and explain the result in your own words.

Expected property: the original, alias and shallow copy observe that inner
mutation; the deep copy does not. Next rebind the alias name to a new list and
check that this rebinding does not replace the original. Finally place a list
inside a tuple: test whether changing that inner list is possible, and distinguish
that action from assigning a different tuple element.

Recall: use a different two-level collection and predict exactly which names
observe a mutation before running it. Explain why two equal lists need not be
the same object.
