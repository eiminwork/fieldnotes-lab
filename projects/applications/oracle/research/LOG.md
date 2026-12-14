# Oracle Historical Recovery Log

## Reconstructed Historical Context

The original development date and a reliable sequence of sessions are unknown.
The surviving [world bible](../docs/WORLD_BIBLE.md),
[implementation plan](../implementation_plan.md), package documentation and
source support reconstruction of a comic-native fantasy RPG concept. No
historical repository was merged, and no earlier experiment results or sessions
are invented here.

## Documented Design Intention

Oracle aims to turn open-ended actions into illustrated narrative panels in a
continuing world. Three realm aesthetics, the Tower, capability-oriented
progression, permanent death and a lasting library of stories are design goals.
They are not all established as completed features.

## Observed Implementation

- [OracleEngine](../packages/oracle-engine/src/services/oracle-engine.ts)
  coordinates actions, credits, narrative, rendering, state updates and panels.
- The [narrative director](../packages/oracle-engine/src/services/narrative-director.ts)
  has external-provider and local rule-based generation paths.
- [Rendering](../packages/oracle-engine/src/services/rendering/) combines
  canonical/procedural assets with tier-dependent external generation.
- Supabase adapters, world time, death/legacy handling and wallet modules are
  present. Runtime reliability and security were not inferred from their names.
- Historical tests exist; no passing historical test result is claimed, and
  module loading during the test-discovery incident below is unestablished.

## Unverified Claims and Architectural Questions

The full persistent multiplayer game, transactional economy, meaningful image
quality evaluation, predictable narrative progression and end-to-end service
integration remain unverified. Documentation revisions and source behavior
differ in places, including randomness and aesthetic evaluation.

## Recovery Activity: 2026-12-13

- Developer confirmed Archived status and preservation rather than restarting
  development. Archived is not a completeness or correctness claim.
- Reused the bounded privacy audit and verified hashes before copying 153
  source/configuration/test files in their original workspace organization.
- Retained the original package README, world bible, plans, legitimate credential
  handling, payment/wallet code, source tests and package attribution.
- Replaced fixed database configuration with required environment interpolation;
  replaced private seed account selectors with consistent non-routable examples.
  The original source tree was not edited.
- Excluded real environment state, dependencies, caches, build metadata and
  editor/AI tool state. No application, migration, payment or model call was
  explicitly launched.
- Added metadata, README, architecture, limitations and scoped rights notices.
  Snapshot/catalogue validation is distinct from historical application testing;
  exact performed checks are recorded in the repository review.

AI assisted inspection, reconstruction and documentation. This assistance does
not establish exclusive human authorship of all implementation details or turn
static observations into runtime evidence.

An overly broad recovery-tool Bun test discovery command reached copied
worktrees and timed out. Historical test-module loading could not be established;
the invocation is not a passing historical test or proof of non-execution. The
runner was scoped to synthetic tests and automatic installation disabled. See
the [incident limitations](../docs/LIMITATIONS.md). Explicit catalogue test/build
runs are separate successful checks, not application validation.

## Final Local Validation: 2026-12-13

Four explicitly scoped Fieldnotes catalogue tests and the isolated static build
passed. Exact snapshot/staged-byte checks, metadata and relative links passed.
Current inspection found no unexpected dependency/source artifacts or modified
historical lockfiles in the recovery worktrees. This does not resolve unknown
module loading or external-cache effects from the earlier incident. No
historical application test pass or service functionality is claimed.

## Future Investigation

1. Establish a safe isolated database and authorization test contract.
2. Evaluate atomic credit deduction, retries and failure recovery without money.
3. Measure visual continuity and quality using actual rendered panels.
4. Compare reproducible narrative/action policies and provider fallbacks.
5. Test world-state concurrency, legacy persistence and schema compatibility.

These are proposed investigations, not performed experiments. See
[architecture](../docs/ARCHITECTURE.md) and
[limitations](../docs/LIMITATIONS.md).
