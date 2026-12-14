# Neaigon Historical Recovery Log

## Reconstructed Historical Context

The original development date and a reliable sequence of development sessions
are unknown. No historical Git repository was imported. Source organization,
build declarations and test files support reconstruction of an experimental
assistant concerned with empirical knowledge acquisition and retained evidence.
They do not establish when or why each mechanism was written.

## Observed Implementation

- A cognitive loop separates experiment selection, prediction, execution and
  observation: [cognitive_loop.cpp](../src/engine/cognitive_loop.cpp).
- A graph stores probability-related counts and provenance, while SQLite memory
  stores episodes: [causal_graph.cpp](../src/knowledge/causal_graph.cpp) and
  [pattern_memory.cpp](../src/knowledge/pattern_memory.cpp).
- Negative knowledge, decay, assembly and cross-language helpers are wired into
  the broader engine. Wiring is not proof of effective learning.
- Existing C++ tests provide historical testing material, not recovered passing
  results. No test outcomes or benchmark measurements were inferred.

## Documented Design Intention

The architecture seeks a system that improves decisions by experimentally
checking claims and reusing evidence. Autonomous learning, transfer and
verification are design directions. They were not converted into validated
achievements by this documentation.

## Unverified Claims and Unfinished Work

Rigorous causal inference, general proof of correctness, safe autonomous
execution, calibrated confidence and reliable program synthesis remain
unestablished. The local execution fallback and experimental proof helpers are
explicit barriers to treating the agent as trusted infrastructure.

## Recovery Activity: 2026-12-13

- Developer confirmed Archived status and preservation rather than restarting
  development. It may be reactivated later.
- Reused the bounded privacy audit and verified source hashes before copying.
- Preserved 151 source/configuration/test files in their existing organization.
- Omitted runtime memory, caches and build products; anonymized absolute home
  paths in four files. The original files were not edited.
- Added README, metadata, architecture, limitations and rights documentation.
- A later package-metadata license check identified the original `ISC`
  declaration, initially held for clarification. The developer subsequently
  recalled it as an unintended template default and explicitly authorized
  `UNLICENSED` and `private: true` in the imported copy. That correction is based
  on their recollection, not independent proof of prior distribution. Applicable
  prior rights are not revoked; the original manifest remains unchanged.
- Root policy changes were consolidated onto the independent
  `chore/copyright-policy` branch; this project retains its own scoped notice.
- Preserved legitimate parser tokens and example identifiers that produced
  heuristic false positives rather than deleting implementation files.
- No agent, demo, historical test, build, model integration or deployment ran.
  Recovery validation concerns metadata/catalogue/snapshot integrity only; the
  repository review records the exact checks actually performed.

AI assisted static inspection, historical reconstruction and documentation.
Descriptions remain interpretations tied to source evidence, not an independent
claim of human authorship for every implementation detail.

## Final Local Validation: 2026-12-13

Four explicitly scoped Fieldnotes catalogue tests and the isolated static
catalogue build passed after the metadata correction. Final snapshot checks
verified metadata, relative links, source/destination hashes, staged bytes and
the reviewed secret classifications. The original source hashes remain intact.
These are recovery/catalogue results, not native-agent, formal-proof or
historical C++ test results. No autonomous system was launched.

## Future Investigation

1. Define a fail-closed execution boundary before any new autonomy experiment.
2. Compare exploration policies on controlled tasks with fixed budgets.
3. Measure confidence calibration and sensitivity to dependent observations.
4. Define precisely what each verification status guarantees.
5. Test transfer and code assembly on unseen cases with counterexamples.

These are proposed investigations. No associated experiments or results are
claimed. See [architecture](../docs/ARCHITECTURE.md) and
[limitations](../docs/LIMITATIONS.md).
