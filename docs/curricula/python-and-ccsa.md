# Python And CCSA Curriculum

## Scope And Sources

For a second-year Applied Computer Science student preparing independently for
Python programming and Classic Computer Science Algorithms (CCSA) examinations.
This roadmap contains **54 proposed projects: 7 supplemental Python projects and
47 course-derived CCSA projects**. Only Python Fundamentals is activated, with
status **In progress**; all other entries are **Planned**. None is mastered.
All 47 CCSA project directories are prepared on area/algorithms. Their analysis sections and implementations are intentionally unfinished.

- Supplemental reference: [official Python tutorial](https://docs.python.org/3/tutorial/). Consult selectively, then implement without copying examples as solutions.
- Course reference supplied by the student: Stijn Lievens, **Classic Computer Science Algorithms**, HOGENT, course notes edition **10 September 2026**. Chapter names below follow the supplied roadmap.
- The private PDF was not available in this checkout during preparation. Chapter-level references are used intentionally; section numbers, exact pseudocode and algorithm-specific hypotheses must be checked against the private notes before activation. Do not invent them.
- Separate official GitHub programming exercises, supplied tests, submission interfaces and exact examination requirements have not been provided. Adapt independent projects to them only when received. These public exercises/tests are not substitutes for those materials.

## Activation And Dependencies

Python projects belong to `programming-languages`, language `Python`; CCSA
projects belong to `algorithms`, normally implemented in Python. Appendix A is
primarily theoretical and does not require algorithm implementations. Future
language metadata should reflect files actually used, not force a Python stub.

The category was prepared on `chore/programming-languages-category`, commit
`5ea8316`, and was integrated through PR #9 before this curriculum in PR #10.
The first project branch is `programming-languages/python-fundamentals`.
The curriculum is public preparation, not evidence that the planned projects are completed.

When intentionally beginning a future subject, check prerequisites and the
private course reference, agree contracts (including empty input), and use the
existing `npm run new -- project <category> <id> "Title"` scaffolder on an approved
base. Use expected branch `<category>/<id>`. Preserve the existing `project.json`
schema: `id`, `title`, `summary`, `status`, `languages`, `tags`. Do not add curriculum
tracking fields to that schema. Plan entries remain here until activated.

Use README, project.json, src/, tests/, exercises/, research/LOG.md and notes/
where useful, with applicable root ownership notices. Keep source empty or
interface-only until the student implements it. Each activated README must state
objective, prerequisites, course references, concepts, original independent
exercises and mastery criteria. Use only necessary infrastructure and no solutions.

## Study And Examination Method

Every project follows four separate activities:

1. **Understand:** explain definitions in your own words, read pseudocode, identify assumptions and invariants, and manually trace normal and boundary cases.
2. **Implement:** translate or modify pseudocode and write Python independently. Mentor may offer progressive conceptual hints, never automatic completed solutions. Record assistance honestly.
3. **Verify:** run scoped tests, investigate failures, justify behavior and invariants, and derive time and relevant auxiliary/total space complexity. Passing tests alone is not mastery.
4. **Recall:** solve an unfamiliar variation without AI, documentation or the previous implementation. Record what you can genuinely reproduce; retry gaps later without silently marking them mastered.

Every table row below states a practical exercise, a theoretical/examination
exercise and project-specific evidence to seek during independent recall.
Those criteria supplement, not replace, the four activities. Manual simulation,
pseudocode modification, invariant arguments and theoretical properties remain
required even when the code is correct. Explain time/space bounds with their
assumptions, distinguish worst/average/best cases where relevant, and practice
unfamiliar inputs rather than memorizing one implementation.

Prioritize Python 1-3, begin CCSA Chapter 1, and study Python 4-6 just before the
linked/reference/recursive/testing topics that need them. Basic test execution
can start now without completing the testing project. Python Advanced is deferred
until after examinations except for individual concepts demonstrably needed sooner.
The ordering is a dependency guide, not an invented official exam schedule.

## Supplemental Python Objectives

These are supporting language objectives, not claims about the official CCSA syllabus.
All prerequisites refer to project slugs; prior mathematical basics are assumed.

| # | Project / topics | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 1 | [python-fundamentals](../../projects/programming-languages/python-fundamentals/README.md): variables, dynamic typing, integers/floats, booleans, strings, operators, comparisons, conditionals, for/while, range, I/O, expressions and conversions | Prior basic programming experience; approved category | Eight original CLI exercises, no solutions | Predict types/output, trace loops and termination; independently solve a new combined task |
| 2 | `python-collections`: lists, indexing/slicing, tuples, dictionaries, sets, mutability, references, aliasing, shallow/deep copying, comprehensions | python-fundamentals | Process and copy small collections | Draw alias diagrams and predict mutation effects; independently choose and justify a collection |
| 3 | `python-functions`: parameters, returns, scope, defaults, hints, modules/imports, mutable arguments, basic standard library | python-collections | Decompose a small program into functions/modules | Trace scope and mutable-default behavior; reproduce a clean interface without reference |
| 4 | `python-object-oriented-programming`: classes, instances, self, constructors, attributes/methods, references, None, composition, inheritance, equality/hashing | python-functions | Model small collaborating objects | Draw object references; explain equality/hash consistency and None; independently model a variation |
| 5 | `python-recursion`: recursive calls, base cases, termination, call stack, tracing, mathematical functions, collection processing | python-functions | Original mathematical and collection recursion tasks | Trace stack frames, justify progress to a base case and stack space; reproduce a fresh recursion |
| 6 | `python-testing-and-debugging`: assertions, unittest (or supplied course framework later), tracebacks, breakpoints, edge cases, test design, expected behavior | python-functions | Test and debug a small self-written program | Explain why tests miss bugs and distinguish expected/actual behavior; diagnose an unfamiliar failure |
| 7 | `python-advanced`: iterators, generators, decorators, context managers, special methods, advanced typing, packaging, profiling, concurrency, async | python-object-oriented-programming; python-testing-and-debugging; post-exam unless needed | Small isolated experiments rather than a framework | Explain execution/lifetime and concurrency assumptions; independently demonstrate one concept at a time |

## CCSA Course-Derived Objectives

### Chapter 1 - Zoeken en sorteren

Core prerequisites: Python fundamentals, collections and functions; recursion
before recursive variants. Treat pseudocode as an object of study, not merely
instructions to translate. Cover iterative and recursive pseudocode, manual
simulation, algorithm modification, time complexity, growth-rate ordering,
arithmetic sums and geometric sums.

**Contracts:** course linear search returns the **first matching index or -1**.
Binary search also requires the **first matching index**, not any duplicate.
Before activation, explicitly agree absent-result and empty-input behavior for
binary search and verify against official practical interfaces. The proposed
independent convention is -1 for no match, including empty input, but it is not
an approved replacement for an official specification. Also agree sort mutation,
return values, ordering and duplicates; do not silently substitute contracts.

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 8 | [linear-search](../../projects/algorithms/linear-search/README.md) | python-functions; python-collections | Iterative and recursive first-index search after empty-input agreement | Trace duplicates/absence; state invariant, termination and linear worst-case bound; reproduce a variation |
| 9 | [binary-search](../../projects/algorithms/binary-search/README.md) | linear-search; python-recursion | Search sorted data, preserving first-match behavior | Trace interval bounds with duplicates; modify pseudocode without losing first-match property; derive logarithmic bound |
| 10 | [selection-sort](../../projects/algorithms/selection-sort/README.md) | linear-search | Sort small sequences with agreed mutation contract | Trace each selection; justify sorted-prefix invariant and quadratic comparisons |
| 11 | [insertion-sort](../../projects/algorithms/insertion-sort/README.md) | selection-sort | Insert elements into an ordered prefix | Trace shifts and duplicates; justify invariant, stability and best/worst time under the chosen variant |
| 12 | [merge-sort](../../projects/algorithms/merge-sort/README.md) | insertion-sort; python-recursion | Recursive split and merge, with explicit buffer contract | Trace recursion/merge; derive time from levels, auxiliary memory and stability conditions |
| 13 | [bubble-sort](../../projects/algorithms/bubble-sort/README.md) | insertion-sort | Adjacent-swap sorting with specified stopping rule | Trace passes; compare optimized/unoptimized behavior and prove ordered-suffix property |
| 14 | [algorithm-complexity](../../projects/algorithms/algorithm-complexity/README.md) | linear-search; binary-search; selection-sort; merge-sort | Count operations in self-written loop/recursion examples | Order growth rates, evaluate arithmetic/geometric sums, derive bounds and distinguish input size from value |

### Chapter 2 - Gelinkte lijsten

Use dynamic node references rather than silently replacing linked structures
with built-in lists. Study insertion, removal, search, anchor components,
operation complexity and array/list trade-offs. Agree empty removal/error
contracts and ownership of node references when each project starts.

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 15 | [singly-linked-list](../../projects/algorithms/singly-linked-list/README.md) | python-object-oriented-programming; algorithm-complexity | Nodes, head anchor, search, insert and remove | Draw pointer changes and unreachable nodes; justify costs with/without a predecessor/tail |
| 16 | [sentinel-linked-list](../../projects/algorithms/sentinel-linked-list/README.md) | singly-linked-list | Sentinel/anchor variant and empty-list operations | Explain which boundary cases the sentinel removes and which remain; trace invariant preservation |
| 17 | [doubly-linked-list](../../projects/algorithms/doubly-linked-list/README.md) | sentinel-linked-list | Bidirectional links, insertion and removal | Trace both directions after each update; explain extra memory and operation trade-offs |
| 18 | [stack](../../projects/algorithms/stack/README.md) | singly-linked-list | LIFO push/pop/peek | Trace empty/nonempty states, specify underflow and derive costs; reproduce a stack application |
| 19 | [queue](../../projects/algorithms/queue/README.md) | singly-linked-list | FIFO enqueue/dequeue with appropriate anchors | Trace last-element removal and head/tail invariants; explain constant-time requirements |
| 20 | [balanced-parentheses](../../projects/algorithms/balanced-parentheses/README.md) | stack | Validate agreed bracket alphabet and nesting | Trace stack for malformed prefixes; explain why counts alone are insufficient |
| 21 | [postfix-evaluation](../../projects/algorithms/postfix-evaluation/README.md) | stack; python-functions | Evaluate a specified token/operator domain | Trace operand order and malformed input contracts; independently evaluate an unfamiliar expression |
| 22 | [infix-to-postfix](../../projects/algorithms/infix-to-postfix/README.md) | postfix-evaluation; balanced-parentheses | Convert expressions with explicit precedence/associativity | Trace operator stack and parentheses; modify for an agreed operator without changing associativity silently |

### Chapter 3 - Hashtabellen

Preserve course terms **closed hashing** and **open hashing** in project notes;
do not replace them with conflicting terminology from another source. At
activation, verify the private notes' exact labels and definitions for linear
probing and chaining, recording their mapping explicitly. Distinguish hash codes
from table-index hash functions, and state assumptions behind average costs.

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 23 | [hash-functions](../../projects/algorithms/hash-functions/README.md) | python-object-oriented-programming; algorithm-complexity | Explore original key-to-code and code-to-index examples | Explain collisions, equality/hash consistency, distribution and table-size effects |
| 24 | [hash-table-linear-probing](../../projects/algorithms/hash-table-linear-probing/README.md) | hash-functions | Insertion, search and deletion under linear probing | Trace clusters, wrap-around and deletion markers; justify termination/full-table behavior and performance assumptions |
| 25 | [hash-table-chaining](../../projects/algorithms/hash-table-chaining/README.md) | hash-functions; singly-linked-list | Bucket-chain insertion, search and deletion | Trace collisions and removals; compare load factor, memory and worst/expected costs with probing |
| 26 | [associative-array-applications](../../projects/algorithms/associative-array-applications/README.md) | hash-table-linear-probing; hash-table-chaining | Original counting/indexing application | Choose a representation, justify costs, and explain why expected constant time is not a worst-case guarantee |

### Chapter 4 - Bomen

Cover rooted-tree terminology, both array-of-children and first-child-next-sibling
representations, memory usage and empty references, preorder/postorder, recursive
calculations, binary-tree properties, inorder, BST ordering, min-heaps and priority
queues. Agree duplicate-key policies and empty-tree behavior before coding.

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 27 | [rooted-tree](../../projects/algorithms/rooted-tree/README.md) | python-object-oriented-programming; python-recursion | Construct a small rooted structure | Identify root, parent, child, sibling, leaf, depth, height and subtree using course conventions |
| 28 | [tree-representations](../../projects/algorithms/tree-representations/README.md) | rooted-tree; singly-linked-list | Represent one tree both required ways | Draw conversions; count references including empty references; compare memory and navigation |
| 29 | [tree-traversal](../../projects/algorithms/tree-traversal/README.md) | tree-representations; stack; queue | Preorder/postorder traversal | Manually produce orders and trace recursion; justify visit-once time and stack depth |
| 30 | [recursive-tree-operations](../../projects/algorithms/recursive-tree-operations/README.md) | tree-traversal | Compute original size/height/leaf calculations | Derive base cases and recurrences; explain empty-tree height convention and reproduce a new calculation |
| 31 | [binary-tree](../../projects/algorithms/binary-tree/README.md) | recursive-tree-operations | Left/right representation and inorder | Apply binary-tree properties; distinguish shape from ordering and trace all three traversal orders |
| 32 | [binary-search-tree](../../projects/algorithms/binary-search-tree/README.md) | binary-tree; binary-search | Search, insertion, deletion with chosen duplicates policy | Trace leaf/one-child/two-child deletion; justify BST invariant and height-dependent costs |
| 33 | [binary-heap](../../projects/algorithms/binary-heap/README.md) | binary-tree; algorithm-complexity | Array-backed binary min-heap and priority queue | Trace sift operations, complete shape and order; distinguish heap from BST and derive operation costs |

### Chapter 5 - Graafalgoritmes

Study directed/undirected and weighted graphs, terminology, adjacency matrices
and lists, search simulation, topological order, shortest paths, minimum spanning
trees (MSTs) and travelling salesman. State preconditions such as nonnegative
weights or connectedness and agree disconnected/unreachable behavior explicitly.
Specify tie-breaking only where an exercise demands deterministic output.

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 34 | [graph-representations](../../projects/algorithms/graph-representations/README.md) | python-collections; algorithm-complexity | Represent directed/undirected weighted examples as matrices/lists | Explain vertices, edges, degree, paths, cycles and connectivity; compare storage and operation costs |
| 35 | [generic-graph-search](../../projects/algorithms/generic-graph-search/README.md) | graph-representations; stack; queue | Parameterize frontier handling and visited state | Trace discovery/expansion, disconnected components and cycles; state invariant and termination assumptions |
| 36 | [breadth-first-search](../../projects/algorithms/breadth-first-search/README.md) | generic-graph-search | FIFO graph traversal | Trace layers, predecessor information and unreachable nodes; justify O(V+E) with lists |
| 37 | [depth-first-search](../../projects/algorithms/depth-first-search/README.md) | generic-graph-search; python-recursion | Recursive/stack graph traversal | Trace active/finished states and cycles; compare time/space and order with BFS |
| 38 | [topological-sort](../../projects/algorithms/topological-sort/README.md) | depth-first-search | Order an agreed directed acyclic graph representation | Trace dependencies; detect why cycles prevent an order; explain non-uniqueness and verify an order |
| 39 | [unweighted-shortest-path](../../projects/algorithms/unweighted-shortest-path/README.md) | breadth-first-search | Recover a minimum-edge path or agreed unreachable result | Explain BFS distance/predecessor invariant; distinguish path reconstruction from traversal |
| 40 | [dijkstra](../../projects/algorithms/dijkstra/README.md) | unweighted-shortest-path; binary-heap | Weighted shortest paths with nonnegative weights | Trace relaxation and settled nodes; justify preconditions and representation-dependent cost |
| 41 | [prim](../../projects/algorithms/prim/README.md) | graph-representations; binary-heap | MST growth from a start vertex | Trace crossing edges; justify cut property and distinguish MST weight from shortest-path distance |
| 42 | [kruskal](../../projects/algorithms/kruskal/README.md) | graph-representations; merge-sort | MST from ordered edges with component tracking | Trace cycle rejection/component changes; derive cost for the chosen component structure and compare with Prim |
| 43 | [travelling-salesman](../../projects/algorithms/travelling-salesman/README.md) | prim; tree-traversal; algorithm-complexity | Small exact examples and the course's triangle-inequality approximation after checking its private pseudocode | Distinguish tours from MSTs; explain triangle inequality, approximation guarantee and its hypotheses using the verified course algorithm |

The approximation implementation and bound must match the notes when available;
do not silently substitute a different TSP heuristic or claim an unverified ratio.

### Chapter 6 - Zoekalgoritmes

Distinguish a state-space model from its search procedure. Cover states, actions,
transition models, initial states, goal tests and path costs. Compare tree and
graph search; BFS/DFS state-space search; completeness, optimality, time and space;
depth limits, iterative deepening, UCS, greedy best-first and A*. State each
guarantee's hypotheses (branching, depth, costs, cycle handling and heuristic).

| # | Project | Prerequisites | Practical implementation | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 44 | [state-space-search](../../projects/algorithms/state-space-search/README.md) | graph-representations; python-functions | Model an original small puzzle with actions, transitions, start, goals and costs | Separate state from search node/path; specify legal transitions and identify modelling mistakes |
| 45 | [tree-based-search](../../projects/algorithms/tree-based-search/README.md) | state-space-search; breadth-first-search; depth-first-search | BFS/DFS search nodes without global repeated-state pruning | Trace duplicate states and cycles; compare completeness/optimality and time/space using explicit assumptions |
| 46 | [graph-based-search](../../projects/algorithms/graph-based-search/README.md) | tree-based-search; hash-table-chaining | Add repeated-state tracking with an explicit replacement policy | Explain frontier/explored interactions and when pruning can lose a better path; contrast with tree search |
| 47 | [depth-limited-search](../../projects/algorithms/depth-limited-search/README.md) | tree-based-search; python-recursion | Depth cutoff with distinct failure/cutoff results | Trace limit zero and goals at the boundary; state termination/completeness limits and stack space |
| 48 | [iterative-deepening-search](../../projects/algorithms/iterative-deepening-search/README.md) | depth-limited-search | Repeated depth-limited searches | Count repeated work with geometric sums; justify conditional completeness/optimality and memory trade-off |
| 49 | [uniform-cost-search](../../projects/algorithms/uniform-cost-search/README.md) | graph-based-search; binary-heap; dijkstra | Expand by cumulative path cost | Trace goal-test timing and cheaper rediscoveries; state positive-cost/completeness assumptions and optimality conditions |
| 50 | [greedy-best-first-search](../../projects/algorithms/greedy-best-first-search/README.md) | graph-based-search; binary-heap; state-space-search | Expand by heuristic estimate alone | Give an original misleading-heuristic example; explain why low h alone does not ensure optimality/completeness |
| 51 | [a-star-search](../../projects/algorithms/a-star-search/README.md) | uniform-cost-search; greedy-best-first-search | Expand by g+h with explicit repeated-state/reopening rules | Trace priorities; distinguish admissibility from consistency and tree/graph optimality conditions; analyze space |
| 52 | [heuristic-design](../../projects/algorithms/heuristic-design/README.md) | a-star-search | Derive heuristics from relaxed problems and compare them | Prove lower bounds/consistency where valid; compare dominance and safe combination rules without overclaiming |
| 53 | [pattern-databases](../../projects/algorithms/pattern-databases/README.md) | heuristic-design; breadth-first-search; uniform-cost-search | Build a small abstract-state distance lookup only after defining the abstraction | Explain offline time/memory, admissibility and conditions for combining patterns; distinguish max from unjustified sums |

### Appendix A - Complexiteitstheorie

| # | Project | Prerequisites | Practical activity | Theory / independent recall criterion |
| --- | --- | --- | --- | --- |
| 54 | [computational-complexity-theory](../../projects/algorithms/computational-complexity-theory/README.md) | algorithm-complexity; travelling-salesman | Classify small decision-problem examples and draw reduction arguments; implementations optional | Explain polynomial time, P, NP, polynomial reductions and direction, completeness, NP-completeness, halting undecidability and unresolved P versus NP; distinguish NP-hard from NP-complete and undecidable from merely expensive |

## Ownership And Private Materials

The root [ownership policy](../../LICENSE) applies to eligible original
contributions. AI assisted this roadmap and starter scaffolding; no exclusive
ownership is asserted where generated authorship/rights are unestablished.
The course notes belong to their respective copyright holders. Keep the full PDF,
extensive copied text, proprietary solutions and instructor-supplied tests out of
the public repository. Private course files should live outside this checkout,
not merely in an accidentally untracked project folder. Use original explanations
and chapter/verified section references. Verify permission before publishing any
official practical material. Never upload private course files as model context
without an appropriate separate decision and permission.
