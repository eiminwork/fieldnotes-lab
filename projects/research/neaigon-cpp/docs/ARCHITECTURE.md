# Neaigon Architecture

## Evidence and System Boundary

This document records static source observations, reconstructed interpretation
and explicitly unverified intentions. It is not runtime validation. The boundary
is this C++/Python prototype, its local persistence and optional integrations,
not any surrounding historical project.

## Lifecycle and Composition

[main.cpp](../src/main.cpp) is the native entry point.
[cognitive_engine.cpp](../src/engine/cognitive_engine.cpp) constructs the graph,
SQLite memory, sandbox, planner, observer, language interface, verifier and
learning helpers. It also contains connectivity checking; startup is therefore
not equivalent to a passive, network-free inspection.

Initialization wires many modules, but the existence of those connections is
not evidence that every module is effective or correctly ordered. Shutdown
persists graph state. The original memory database is deliberately absent.

## Cognitive Loop

[cognitive_loop.cpp](../src/engine/cognitive_loop.cpp) coordinates autonomous
cycles. Its operational distinction is between a proposed action, a prediction,
and the observation produced by executing that action.

1. Select an experiment with the planner and available knowledge.
2. Predict or establish expected behavior.
3. Execute through the sandbox abstraction.
4. Observe outputs, exit status, timing and other recorded features.
5. Update graph evidence and store an episode.
6. Use the accumulated state to guide later exploration or explanation.

Request interpretation is delegated to
[language_interface.cpp](../src/engine/language_interface.cpp) and surrounding
engine logic. It is distinct from execution evidence: model-generated proposals
are not automatically verified observations.

## Planning and Acquisition

[planner.cpp](../src/engine/planner.cpp) contains exploration strategies and
knowledge-sensitive selection. Curriculum, uncertain relationships, known
negative evidence and execution cost inform selection paths.

[cognitive_research.cpp](../src/engine/cognitive_research.cpp) and the
[knowledge modules](../src/knowledge/) support extraction/research and follow-up
experiments. Documentation is evidence of what a library claims, not necessarily
what execution will demonstrate. Source text and model responses are untrusted
inputs to this pipeline.

## Knowledge Representation

[causal_graph.hpp](../src/knowledge/causal_graph.hpp) defines graph entities,
relationship records, evidence/provenance and verification-state labels.
[causal_graph.cpp](../src/knowledge/causal_graph.cpp) implements confidence and
state updates. Relationships retain success/failure counts; the inspected
probability calculation is `alpha / (alpha + beta)`.

This is a probabilistic evidence representation. Its name does not make an edge
a demonstrated causal law. Observation selection, environmental confounding,
shared failures and distribution shift all affect interpretation.

Knowledge provenance distinguishes sources such as execution, documentation,
model hypothesis and correction. A label such as verified should be understood
relative to the module's actual checks, not as universal verification.

## Episodic Persistence

[pattern_memory.cpp](../src/knowledge/pattern_memory.cpp) uses SQLite to retain
episodes with intent, action, prediction and observation. Optional full-text
indexing supports retrieval where available. Graph state also persists through
database operations. These mechanisms support reuse without model-weight training.

The graph summarizes relationships; episodic memory retains contextual trials.
Neither is an immutable scientific evidence ledger. Database contents and their
privacy implications were outside the recovery snapshot.

## Learning Modules

| Module | Observed Responsibility | Interpretation Boundary |
| --- | --- | --- |
| [negative_knowledge.hpp](../src/learning/negative_knowledge.hpp) | Represent failures/refutations for planning | Avoiding known failure does not prove a new action safe |
| [decay_scheduler.hpp](../src/learning/decay_scheduler.hpp) | Age or reconsider confidence | No calibration study was recovered/validated here |
| [code_assembler.cpp](../src/learning/code_assembler.cpp) | Compose operations and graph-derived patterns | Generated programs may be incorrect or unsafe |
| [cross_language_transfer.hpp](../src/learning/cross_language_transfer.hpp) | Relate/verify patterns across languages | General semantic equivalence is unestablished |
| [deep_verifier.cpp](../src/learning/deep_verifier.cpp) | Layer checks and execution-oriented evidence | A successful pipeline is not a complete proof |
| [self_improver.hpp](../src/learning/self_improver.hpp) | Improvement/repair orchestration hooks | Reliable self-improvement is an unverified ambition |

The assembler includes seeded language operations. Its architecture seeks
structured assembly rather than unrestricted generation alone, but no synthesis
quality or cross-language correctness result is asserted.

## Execution and Security

```mermaid
flowchart TD
  A[Action] --> S[Sandbox manager]
  S --> D[Docker path when available]
  S --> N[Namespace isolation path]
  S --> L[Local subprocess fallback]
  D --> O[Observation]
  N --> O
  L --> O
```

[sandbox.cpp](../src/engine/sandbox.cpp) attempts isolation paths and can fall
back to local execution. [local_sandbox.cpp](../src/engine/local_sandbox.cpp)
contains subprocess-oriented execution support. The fallback is a serious
boundary failure for untrusted commands: labels, timeouts and output capture do
not provide filesystem/network/process isolation. This was documented, not fixed.

The types in [types.hpp](../src/types.hpp) describe configuration and results;
they do not independently enforce containment. Anonymized home paths in the
snapshot are privacy placeholders, not valid deployment configuration.

## Math, Verification and Model Boundaries

[math_sandbox.hpp](../src/engine/math_sandbox.hpp) and
[verification_sandbox.cpp](../src/engine/verification_sandbox.cpp) expose symbolic
and SMT-oriented experiments. They depend on modeled properties and external
tool availability. Some helpers use simplified proof scaffolding; a favorable
status cannot be interpreted as a general theorem about arbitrary source.

[api_server.py](../api_server.py) provides another interaction/model bridge.
Ollama-facing requests and the native language interface are external integration
boundaries, not independent evidence that a suggested action is correct. The
Python bridge and native interfaces were not started during recovery.

## Trade-offs and Open Questions

Explicit evidence, provenance and persistence improve inspectability compared
with an opaque response-only assistant. The trade-off is a large surface of
execution, mutable confidence, environment-sensitive observations and incomplete
verification machinery. Practical reliability requires controlled trials,
well-defined failure handling and fail-closed execution boundaries. None was
established by merely preserving these modules.

See [limitations](LIMITATIONS.md) and the [research log](../research/LOG.md).
