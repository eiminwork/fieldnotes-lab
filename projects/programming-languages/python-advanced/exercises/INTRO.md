# Deferred Python Experiments

These are **post-exam**, optional, original exercises. First read the relevant
[basics](../BASICS.md) and official reference. Do one group at a time.

## Shared Contract

Each filename below is relative to `src/`. Keep imports free of input/output
side effects. No network, private-file access, package publication, third-party
dependency or automatic test command is required. Write your own checks and
compare actual observations rather than treating predicted timings as measured.

## 1. Consume A Generator

File: `iterator_lab.py`. Write `word_lengths(words)` as a generator that yields
one length for each string in an iterable, preserving order and not eagerly
turning the whole iterable into a list. For `["map", "", "tree"]`, consuming
the results produces `[3, 0, 4]`; empty input produces no values.

Trace when execution begins, what happens at each `yield`, and what exhaustion
means. Consume a particular iterator twice and explain the second result. Check
that errors in later items do not occur before those items are actually requested.

Recall: independently design another lazy transformation and explain when a
list comprehension would be simpler or preferable.

## 2. Wrapper And Resource Lifetimes

File: `resource_lab.py`. First write a `count_calls(function)` decorator whose
returned callable forwards arguments/results and has a `calls` attribute that
starts at 0 and increases for every invocation, including an invocation that
raises. Preserve the wrapped function's name/docstring with documented tools.
Use your own tiny demonstration function; do not wrap real exercise implementations.

Separately create `open_text()`, a no-argument context manager for an in-memory
`io.StringIO` resource. This name makes the resource exercise testable.
The yielded resource starts open and is closed on leaving the `with` body, even
when the body raises. The original exception must propagate, not disappear.
Check normal exit and exceptional exit, and explain cleanup timing.

Recall: explain decorator application time versus call time, then the separate
entry/body/exit stages of a context manager, without looking at this module.

## 3. Protocols, Hints And A Package Plan

File: `reading_queue.py`. Design an iterable `ReadingQueue(titles)` accepting an
iterable of string titles.
Define the constructor's copying policy yourself and write it down before code.
Require `len(queue)` to report the number of stored titles; iteration preserves
insertion order; repeated iteration over an unchanged queue starts afresh.
Document a useful `repr` format and verify it against your own chosen contract.
Empty queues have length zero and yield no titles.

Explain the special methods involved. Add type hints, then describe one useful
structural protocol for a consumer that only needs iteration; do not pretend
that annotations enforce it at runtime. Read the official packaging tutorial and
explain a suitable package layout and metadata, without publishing anything.

Recall: explain module versus package versus distribution, and independently
state the iterable behavior a consumer actually depends on.

## 4. Measure Waiting And Work Separately

File: `timing_lab.py`. Create your own tiny pure calculation and measure it with
`timeit` using a stated input and repetition count. Use `cProfile` on a separate
small driver and identify what its output measures; no specific speed is required.

Next implement `async delayed_label(label: str, delay: float) -> str` for
nonnegative delays, using asynchronous waiting and returning the label. Compare
sequential awaiting with launching several such tasks together. Verify results,
failure/cancellation behavior and cleanup, not a brittle exact elapsed time.
Use only short local waits and no network. Explain why overlapping waits does
not demonstrate parallel CPU execution. Separately describe how a small
`ThreadPoolExecutor` experiment would differ; execute it only when studying threads.

Recall: choose between synchronous, threaded, process and async approaches for
new hypothetical workloads, explaining the assumptions and why simpler code may win.
