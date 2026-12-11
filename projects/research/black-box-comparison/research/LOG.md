# Research log — Black-box comparison

> An investigation into adaptive input-space exploration and observable behavioral differences between independent software implementations.

**Author:** Benjamin  
**Started:** December 2026  
**Status:** Algorithm design / initial investigation  
**Implementation:** Pending experimental validation

## 1. Research question

How effectively can two deterministic black-box implementations be compared within a finite testing budget, without access to their internal logic?

The investigation focuses on discovering observable behavioral differences, exploring their boundaries and identifying potential patterns through systematic and adaptive input selection.

## 2. Hypothesis

A combination of hierarchical input-space exploration and adaptive investigation may discover behavioral differences more efficiently than conventional random sampling.

Rather than testing input combinations without considering previous observations, the proposed algorithm uses existing observations to determine which regions of the input space deserve further investigation.

Once a behavioral difference is discovered, surrounding inputs and alternative parameter combinations can be explored to investigate its extent, boundaries and potential patterns.

This hypothesis has not yet been experimentally validated.

## 3. Initial constraints

| Constraint | Definition |
|---|---|
| Input parameters | Two integers |
| Minimum input value | -1,000,000 |
| Maximum input value | 1,000,000 |
| Output | Integer |
| Initial testing budget | 10,000 paired tests |
| Implementation access | None |
| Execution behavior | Deterministic and stateless |

A single test consists of executing both black boxes with the same input combination and comparing their outputs.

The complete input space contains 4,000,004,000,001 possible ordered input combinations, making exhaustive exploration impractical within the defined budget.

## 4. Proposed algorithm

### 4.1 Budget management

The algorithm maintains a centralized counter representing the number of paired tests performed.

Each paired test invokes both black-box implementations using identical inputs. The budget is consumed once per paired test rather than once per individual function invocation.

Consequently, a budget of 10,000 paired tests permits up to 20,000 individual black-box invocations under normal execution conditions.

All test requests should pass through a centralized function, provisionally named `testInputs`, responsible for managing execution and enforcing the testing constraints.

### 4.2 Input tracking

Previously tested input combinations are recorded to prevent unnecessary duplicate executions.

The record preserves the relationship between:

- The original input combination.
- The output of the first implementation.
- The output of the second implementation.
- Whether the outputs are equivalent.
- The observed numerical difference, where applicable.

Input combinations are ordered. Swapping the two parameters may produce different behavior and therefore constitutes a distinct test when the resulting combination differs.

### 4.3 Initial input-space exploration

The initial exploration starts with significant values within the permitted input range:

- Minimum values.
- Maximum values.
- Central values.
- Intermediate values obtained through recursive subdivision.

The intention is to progressively explore increasingly specific regions of the input space while respecting the available testing budget.

This provides a systematic starting point without requiring prior knowledge of the underlying implementation.

The exact subdivision and scheduling strategies remain subject to implementation and experimentation.

### 4.4 Adaptive discrepancy investigation

When a difference is discovered, the algorithm investigates the surrounding input combinations.

Potential exploration operations include:

- Increasing or decreasing individual parameters.
- Swapping parameter values.
- Exploring nearby input combinations.
- Investigating transitions between equivalent and differing outputs.
- Testing recurring intervals and potential behavioral patterns.

The objective is not simply to accumulate counterexamples, but to obtain a better understanding of where observable differences occur.

### 4.5 Behavioral boundary discovery

The investigation considers both equivalent and differing outputs to be valuable observations.

A transition from equivalent outputs to differing outputs may indicate a behavioral boundary. Similarly, a transition from differing outputs back to equivalent outputs may reveal an equally significant boundary.

The algorithm will attempt to investigate these transitions within the remaining testing budget.

Discovered boundaries represent observed evidence and should not automatically be interpreted as complete descriptions of the underlying behavior.

### 4.6 Basic pattern recognition

An additional research direction involves identifying recurring patterns across collected observations.

Potential patterns include:

- Numerical thresholds.
- Repeating intervals.
- Parameter-order dependencies.
- Recurring output differences.
- Regions of equivalent or differing behavior.

Identified patterns may be used to guide subsequent input selection.

The mechanism for recognizing, representing and validating these patterns has not yet been determined.

### 4.7 Execution coordination

All execution requests should pass through the centralized testing mechanism.

This mechanism is responsible for:

- Checking the remaining testing budget.
- Preventing duplicate input combinations.
- Executing both black boxes.
- Recording the resulting observations.

Parallel or concurrent exploration is being considered.

The exact coordination mechanism remains undecided. Particular attention must be given to preventing concurrent tasks from exceeding the global budget or scheduling duplicate tests.

### 4.8 Report generation

After exploration terminates, the collected observations are transformed into a structured research report.

The report should distinguish directly observed behavior from inferred patterns.

Potential report contents include:

- Total paired tests performed.
- Number of individual invocations.
- Number of equivalent observations.
- Number of differing observations.
- Discovered counterexamples.
- Observed behavioral boundaries.
- Potential patterns requiring further investigation.
- Remaining testing budget.
- Known limitations.

The final report structure may evolve alongside the algorithm.

## 5. Experimental protocol

The experimental protocol has not yet been finalized.

| Component | Current decision |
|---|---|
| Proposed strategy | Hierarchical exploration with adaptive investigation |
| Baseline strategy | Not yet selected |
| Test fixtures | Synthetic black-box implementations |
| Testing budget | Initially 10,000 paired tests |
| Random seed | Not yet defined |
| Execution environment | TypeScript / Bun |
| Evaluation metrics | To be finalized |
| Experimental repetitions | Not yet determined |

Experiments should eventually establish whether adaptive exploration provides measurable advantages over simpler input-selection strategies.

All comparative experiments must operate under equivalent constraints and clearly documented execution conditions.

## 6. Results

No experimental results have been produced at this stage.

The proposed approach remains an unvalidated algorithmic design.

No claims regarding superiority, performance, discovery accuracy or completeness are currently supported by experimental evidence.

## 7. Counterexamples and limitations

### Finite exploration

The algorithm cannot exhaustively investigate the permitted input space within the defined testing budget.

The absence of observed differences does not establish functional equivalence.

### Isolated discrepancies

Systematic subdivision may overlook narrow or isolated regions of differing behavior that do not intersect the selected input combinations.

An improved exploration strategy remains an open research question.

### Incomplete boundary discovery

The algorithm may discover portions of a behavioral boundary without discovering its complete extent.

Disconnected regions and irregular behavioral patterns may require additional exploration.

### Pattern uncertainty

Multiple explanations may be consistent with the same collection of observations.

An observed pattern should remain a hypothesis until supported by additional testing.

### Resource allocation

The algorithm must balance investigating previously discovered differences against exploring potentially undiscovered regions.

The allocation of the testing budget between these activities has not yet been finalized.

### Internal behavior

Observable outputs do not necessarily reveal the internal implementation or root cause of a behavioral difference.

The investigation therefore focuses on observable behavior rather than claiming knowledge of inaccessible implementation details.

## 8. Next steps

- Implement the centralized paired-testing mechanism.
- Introduce budget tracking and duplicate-input prevention.
- Implement the initial hierarchical exploration strategy.
- Implement adaptive investigation around discovered discrepancies.
- Investigate behavioral boundary detection.
- Develop structured report generation.
- Establish an experimental baseline and evaluation methodology.
- Evaluate the initial implementation and document its shortcomings.
- Investigate potential improvements through measured experiments.

## 9. Development journal

### Entry 001 — Initial exploration strategy

**Date:** December 11, 2026

The initial algorithmic approach was defined around systematic exploration of a bounded integer input space.

The proposed strategy begins with extreme and central input values, followed by progressive subdivision of the remaining input space.

When a discrepancy is discovered, the algorithm shifts towards investigating related input combinations to identify behavioral boundaries.

A centralized testing function was proposed to coordinate budget management, duplicate detection, execution and observation recording.

An important observation was made regarding behavioral transitions: equivalent outputs are not necessarily less informative than differing outputs. When exploring a region of differing behavior, encountering equivalent outputs may reveal a previously unidentified boundary.

Basic pattern recognition was identified as a potential mechanism for improving subsequent input selection.

The effectiveness of the proposed exploration strategy remains unknown and requires experimental validation.

### Entry 002 — Centralized testing mechanism and adaptive exploration

**Date:** December 11, 2026

Initial implementation of the comparison mechanism has begun.

The current implementation introduces centralized budget enforcement, integer validation, input-range validation and paired black-box execution.

A key-based observation collection has been introduced to retain previously tested input combinations and their corresponding outputs. The key-generation and duplicate-detection mechanisms require further refinement to prevent collisions and improve lookup efficiency.

The exploration strategy has also evolved conceptually.

Rather than following a strictly predetermined sequence of input combinations, the algorithm may temporarily redirect its exploration when observations suggest a potentially meaningful behavioral pattern.

Once such an investigation is exhausted or fails to produce useful information, the algorithm should be capable of resuming its previous exploration state.

The mechanisms for representing unfinished investigations, recognizing patterns, prioritizing exploration tasks and determining investigation termination remain open design questions.

No experimental results have been produced. The implementation remains under development.

### Entry 003 — Adaptive neighborhood exploration and behavioral significance

**Date:** December 11, 2026  
**Status:** Algorithm design

The exploration strategy has been refined to distinguish between mandatory global exploration and adaptive local investigation.

The algorithm will initially investigate extreme input combinations. If no differences are discovered, exploration continues through progressive midpoint subdivision of the input space.

When a discrepancy is discovered, other ongoing exploration paths may be temporarily suspended to preserve the available testing budget and allow the algorithm to investigate the discovered behavior.

#### Local neighborhood investigation

The proposed investigation mechanism explores neighboring input combinations by independently increasing and decreasing each input parameter.

An initial investigation radius of ten units has been proposed, resulting in up to forty neighboring input combinations:

- Increasing the first input parameter.
- Decreasing the first input parameter.
- Increasing the second input parameter.
- Decreasing the second input parameter.

Parameter swapping is also considered as an additional investigation operation.

Previously tested combinations and combinations outside the permitted input range should not consume additional execution budget.

The objective is to investigate the extent of discovered behavioral differences and identify potential boundaries or recurring patterns.

#### Interrupted behavioral patterns

A transition from differing outputs to equivalent outputs does not necessarily establish the final boundary of a discrepancy region.

Differences may recur beyond an interval of equivalent behavior. Consequently, the algorithm should consider whether an apparent boundary represents a permanent transition, an isolated exception or part of a recurring pattern.

The mechanisms for detecting and validating these possibilities remain undecided.

#### Behavioral significance

The initial design primarily treated differing outputs as interesting observations.

Further consideration revealed that equivalent outputs may be equally informative when they occur within regions of predominantly differing behavior.

This introduces a distinction between functional discrepancies and observations that are significant within their surrounding behavioral context.

All tested input combinations will continue to be recorded. The representation and selection of significant observations require further architectural consideration.

#### Behavioral reporting

The proposed report may eventually describe recurring behavior, observed exceptions, discovered boundaries and potential patterns in addition to individual counterexamples.

A methodological limitation identified during technical review is that adaptive input selection may bias the observed distribution of equivalent and differing outputs.

Observed frequencies must therefore not be interpreted as representative of the complete input space without additional experimental justification.

#### Open research questions

- How should suspended exploration paths be represented and resumed?
- What determines whether an observation warrants local investigation?
- How should recurring and interrupted patterns be identified?
- When should local investigation terminate?
- How should the budget be distributed between global exploration and local investigation?
- How should behavioral significance be represented independently of functional inequality?

No experimental results have been produced. These mechanisms remain proposed algorithmic strategies awaiting implementation and validation.

### Entry 004 — Pending implementation

To be documented following the initial implementation.

## 10. Research transparency

AI assistance was used to structure, clarify and document the researcher's explanations and architectural decisions.

The research direction, proposed algorithmic mechanisms and implementation decisions are developed by the author. Suggestions introduced during technical discussions are distinguished from implemented decisions and experimentally validated findings.

No experimental results have been generated or fabricated through AI assistance.
