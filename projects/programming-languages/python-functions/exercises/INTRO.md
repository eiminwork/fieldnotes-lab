# Python Functions Exercises

Read the [basics](../BASICS.md) first.

## Shared Contract

Each filename below is relative to `src/`. These are importable function modules,
not stdin/stdout scripts. Use the named interfaces for these independent exercises
only; no official course interface is known. Importing must not prompt or print.
The function returns a result unless its contract says otherwise. Example calls
are behavioral checks, not implementations or supplied automated tests.

## 1. Return Useful Text

File: `text_tools.py`. Write `format_label(name: str, prefix: str = "Item") -> str`.
It returns the prefix, a colon and one space, followed by the name with leading
and trailing whitespace removed. Preserve internal spaces and letter case.
Do not print inside the function. Name and prefix are strings; validation of
other types is outside this contract.

Examples: `format_label("  Notebook ")` returns `"Item: Notebook"`;
`format_label("Pen", prefix="Supply")` returns `"Supply: Pen"`;
`format_label("")` returns `"Item: "`. Explain the value received by each parameter,
including the default case. Check that the caller can store the return value.

Recall: write a different two-parameter formatting function with a default suffix.
Explain how a caller could use it without displaying the result immediately.

## 2. Mutation Is A Contract

File: `list_tools.py`. Implement `with_tag(tags: list[str], tag: str) -> list[str]`
that returns a new list with `tag` appended while leaving the supplied list alone.
Also implement `add_tag_in_place(tags: list[str], tag: str) -> None`, which mutates
the supplied list and returns `None`. These are flat lists of strings.

For input `labels = ["draft"]`, the first function must return `["draft", "read"]`
when passed `"read"`, but leave `labels` equal to `["draft"]`. Its returned outer
list must be a different object. The in-place version must update `labels` and
return `None`. Test an empty list and an alias held by a caller. Draw references.

Recall: design a pair of functions with another flat-list transformation, one
copying and one mutating. State and verify the ownership difference first.

## 3. Defaults And Import Boundaries

File: `session_tools.py`. Write `start_notes(initial: list[str] | None = None) -> list[str]`.
With no argument, each call must return a fresh empty list. With a list supplied,
return a shallow copy of it, not the same outer list. Do not retain global state.
Explain why a mutable default would be the wrong choice for this contract.

Make two no-argument calls, mutate only the first result and confirm the second
is unchanged. For `initial = ["goal"]`, the result equals that list but is not
the same object. Import your module and `text_tools` in a scratch interpreter;
confirm that neither import prints or asks for input. Separately import `math`
and inspect a documented function using `help(math.sqrt)`.

Recall: independently make an import-safe helper module with a different default
and explain which names are local, which are imported, and when defaults evaluate.
