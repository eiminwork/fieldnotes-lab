<img src="../../../assets/readme/research.svg" alt="Fieldnotes Lab / Research: questions and investigations" width="600">

<p><sub><a href="../../../README.md">Fieldnotes Lab</a> / <a href="../">Research</a> / Project notes</sub></p>

# Neaigon C++

**Status: Archived.** Preserved historical engineering work, not an active
development priority. Archived does not mean completed, functional,
production-ready, permanently abandoned, or experimentally validated.

The imported package metadata is `UNLICENSED` and private following the
developer's clarification that its original ISC field was, to their recollection,
an unintended template default. Applicable prior grants are not revoked; see
[COPYRIGHT.md](COPYRIGHT.md) for the evidence boundary and correction.

> **Execution warning:** the historical sandbox can fall back to local
> subprocess execution when isolation is unavailable. Do not treat it as a
> security boundary. The autonomous agent was not executed in this recovery.

## Overview and Original Objective

Neaigon is an experimental AI systems prototype described in its build metadata
as a Personal Causal Outcome Engine. Its source explores a question: can an
assistant ground decisions in observed command/API behavior and retained
evidence rather than relying only on a language model's assertions?

The original development date is unknown. The account below is reconstructed
from the surviving source, not a contemporaneous research diary. Claims of
novelty, rigorous causality, general correctness, and autonomous reliability have
not been established.

## Concepts and Stack

- C++20 and CMake for the main engine and its modules.
- Python for supporting interfaces, symbolic/verification bridges and tooling.
- SQLite for graph and episodic persistence; JSON for structured observations.
- Optional language-model integration, including Ollama-facing code.
- A web interface and GoogleTest-based C++ test sources.
- Experiment selection, predicted versus observed outcomes, explicit provenance,
  probabilistic confidence, negative knowledge and confidence decay.

Declared dependencies and targets are in [CMakeLists.txt](CMakeLists.txt).
Presence of declarations does not establish an installed or working environment.

## Architecture Summary

```mermaid
flowchart LR
  U[Request or exploration objective] --> I[Intent interpretation]
  I --> P[Planner and experiment selection]
  P --> E[Execution interface]
  E --> O[Observation and comparison]
  O --> G[Probabilistic knowledge graph]
  O --> M[SQLite episodic memory]
  G --> P
  M --> P
  G --> V[Evidence-oriented response]
```

The main engine wires the planner, observer, memories, language interface and
specialized learning modules. The autonomous loop selects an experiment,
predicts an outcome, executes, records the result and updates knowledge.
See [architecture](docs/ARCHITECTURE.md) for source references and boundaries.

## Observed Implementation

- A persistent graph with nodes/edges, success/failure observations, provenance
  and verification-state labels.
- Beta-style confidence updates and separate records of experimental episodes.
- Planner policies for exploration and uncertain knowledge, plus curriculum and
  negative-knowledge hooks.
- Documentation extraction, API probing and research/verification modules.
- Experimental code assembly from operations and learned patterns, repair hooks,
  and cross-language transfer modules.
- Symbolic-math and SMT-oriented experiments, not a general correctness oracle.
- Terminal and optional Python/web interaction paths.

In this implementation, learning primarily means updating graph facts, patterns
and memory. It is not evidence that underlying model weights are retrained.

## Intentions and Unverified Work

The architecture aims at autonomous acquisition of useful, transferable
knowledge. Module names and verification labels do not establish that this goal
was achieved. Cross-language semantic equivalence, robust generalization,
reliable self-improvement and safe autonomy remain unverified. Observed success
does not establish general correctness or rigorous causal inference.

## Repository Structure

| Path | Role |
| --- | --- |
| `src/engine/` | Engine lifecycle, loop, sandboxes, language/math interfaces |
| `src/knowledge/` | Graph, episodic persistence and knowledge extraction |
| `src/learning/` | Experiment interpretation, assembly and learning strategies |
| `src/types.hpp` | Shared configuration and execution/result structures |
| `tests/` | Historical C++ tests; not run during recovery |
| `demos/` | Historical scripts; not run and not safe by default |
| `api_server.py`, `web_ui/` | Optional HTTP/model bridge and interface |
| `docs/`, `research/` | Recovery architecture, limitations and evidence log |

The existing internal organization is retained. No enclosing project or
historical Git history was imported.

## Setup and Usage Boundaries

The source declares a CMake-based build. A developer considering reactivation
should first inspect the build dependencies, configuration and sandbox paths;
obtain an isolated environment; and separately approve any dependency fetching,
build, tests or execution. No historical dependencies were installed here.

Historical CMake conventions suggest `cmake -S . -B build` followed by
`cmake --build build`, but these commands were **not run or verified**. They are
not an assurance that the preserved toolchain currently builds. Do not launch
the executable, autonomous mode, demos, Docker setup or Python API as part of
catalogue validation. Some absolute home-directory paths were anonymized and
must be deliberately configured before any future use.

## Testing and Limitations

The CMake file and [test sources](tests/) provide existing testing infrastructure.
Their presence is not a passing result. No historical test, proof experiment,
benchmark, model call or agent run was performed.

Recovery validation is limited to the snapshot, documentation, metadata and
Fieldnotes catalogue. See [limitations](docs/LIMITATIONS.md), especially the
local execution fallback and incomplete verification helpers.

## Future Investigation

Potential work includes fail-closed isolation, confidence calibration,
counterexample-driven evaluation, controlled exploration baselines and checking
whether stored patterns transfer across languages. These are future questions,
not changes or research results from this recovery.

## Provenance and Rights

Recovered as a clean source snapshot on **2026-12-13**, preserving source and
tests while excluding runtime SQLite memory, caches and build output. Original
files remain unchanged. AI assisted inspection, reconstruction and documentation;
this does not establish exclusive human authorship of every implementation detail.

See the [recovery log](research/LOG.md) and [copyright notice](COPYRIGHT.md).
Original contributions whose ownership is established are All Rights Reserved;
third-party rights, applicable law and GitHub's Terms of Service remain in force.
