# Limitations and Recovery Boundaries

## Confirmed Source Observations

- **Local execution fallback:** [sandbox.cpp](../src/engine/sandbox.cpp) can fall
  back from isolation to local execution. Untrusted commands may affect the host.
  This is a serious security concern; no remediation was applied.
- **Experimental verification:** the
  [verification implementation](../src/engine/verification_sandbox.cpp) contains
  simplified models and scaffolding. In the inspected `prove_for_all` path,
  `proved` is initialized to true before property code is appended. The label is
  not an independently established universal proof.
- **Observation is narrower than correctness:** confidence is updated from
  observed outcomes. Finite successful trials do not establish all-input
  correctness, causal identification or cross-language equivalence.
- **Initialization has effects:** engine construction/initialization wires
  verification and knowledge-seeding helpers and can check connectivity. It was
  not invoked merely to inspect the project.
- **Nonportable historical configuration:** several absolute home paths were
  anonymized. They are placeholders and must not be mistaken for a working setup.

## Potential Concerns, Not Verified Exploits

- Model/documentation inputs can suggest unsafe actions; an execution-based
  verification strategy itself creates an attack surface.
- Graph confidence may be overconfident when trials are dependent or selected
  adaptively. Calibration, counterfactual validity and decay effectiveness are
  research questions rather than demonstrated results.
- Timeouts, process lifecycle, resource limits, filesystem exposure and external
  integration failures need dedicated adversarial evaluation.
- Code assembly and repair hooks may generate plausible but incorrect programs.
  Test coverage of one generated example is not a general safety result.
- Native, Python and web paths may differ in configuration, state and behavior.
  Their end-to-end consistency was not tested.

## Testing and External Requirements

Historical C++ tests and CMake targets are retained. They were not compiled or
executed. Symbolic tools, model runtimes, Docker/namespace behavior, SQLite
features and compiler/library versions were not validated. No benchmark or
research result is claimed from this recovery.

Fieldnotes catalogue tests validate metadata/site integration only. They do not
validate command execution, formal verification, agent behavior or model output.

## Exclusions and Sanitization

- Runtime SQLite memory was excluded without reading it. Learned episodes and
  existing graph state are therefore not part of this source snapshot.
- Build output, Python bytecode and caches were excluded.
- Original Git history, enclosing projects and private recovery/audit reports
  were not imported.
- Absolute home paths in four source/demo files were anonymized. No historical
  algorithm, sandbox policy or learning implementation was repaired.
- Original source files remain unchanged; privacy edits affect only the copy.

No root README was present in the source snapshot; the recovery adds this documentation
alongside the original source layout. Heuristic secret scanning reduces known
exposure but cannot guarantee the absence of all private or restricted material.

## Maturity and Rights

Archived is a developer-confirmed scheduling/preservation decision, not a claim
of completion or permanent abandonment. The imported package's ISC template
metadata was corrected to `UNLICENSED` and private with explicit developer
authorization. Their recollection is not independent distribution evidence; any
applicable prior grants remain valid. See [COPYRIGHT.md](../COPYRIGHT.md).
Third-party rights and unestablished AI/collaborative authorship are not overridden.
