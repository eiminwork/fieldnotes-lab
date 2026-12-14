# Limitations and Recovery Boundaries

## Confirmed Source and Documentation Differences

- The [world bible](WORLD_BIBLE.md) describes avoidance of random outcome logic;
  inspected generation/routing code nevertheless uses random choices. The
  implementation must not be presented as fully deterministic.
- [Aesthetic scoring](../packages/oracle-engine/src/services/aesthetic-scorer.ts)
  is based on prompt/provider metadata, not visual inspection of image pixels.
  The name does not establish a working vision-quality evaluator.
- The inspected engine logs low-scoring panels; it does not demonstrate the
  complete reject/regenerate policy described in broader design material.
- Preserved documents contain different architectural/pricing revisions. Their
  cost estimates are design assumptions, not measured current provider prices.
- The [database wrapper](../packages/oracle-engine/lib/db.ts) contains simplified
  adapter behavior. Its `execute` placeholder is not a general database operation.
- Static password-hash fields in character fallback paths include abbreviated,
  nonfunctional bcrypt-shaped placeholders. They are not live private hashes,
  but they are also not evidence of a complete authentication implementation.

## Potential Correctness and Security Concerns

- Credit charging precedes some generation/persistence work. Atomicity, refunds,
  retries, webhook idempotency and concurrent requests require dedicated review.
- Shared-world consistency, subscription permissions and authorization across
  characters/cells are not validated by static structure.
- External model outputs may be malformed, adversarial or inconsistent with
  stored state. Parsing and validation need behavioral tests.
- Payment, auth, token, wallet, debug and middleware routes remain historical
  implementation, not security-reviewed production services.
- Procedural SVG continuity, diffusion consistency and fallback narrative
  quality were not measured. Neither a provider name nor a score proves quality.
- A local narrative fallback does not establish that database, authentication,
  payments or the full application operate without credentials.

These are review questions, not claims that an exploit or live financial failure
was reproduced. Do not repair them as part of historical preservation.

## Incomplete and Unverified Scope

The complete multiverse, social economy, progression balance, long-term legacy
and multiplayer experience were not established. Source/service/test presence
does not prove an end-to-end functioning game. Archived status expresses the
developer's current priorities, not completion or permanent abandonment.

No historical build, server, migration, payment, webhook, model/image request or
deployment was explicitly launched. Vitest sources are retained for separately
approved future work. Catalogue tests do not validate those behaviors.

## Test-discovery Incident

An overly broad `bun test` invocation from the private recovery-tool directory
traversed copied worktrees and timed out after 120 seconds. Output confirmed
catalogue test execution, but did not establish whether historical TypeScript
test modules loaded or automatic dependency resolution was attempted. This
invocation is not counted as successful validation, and absence of historical
execution or dependency-resolution side effects cannot be certified from its
output. No surviving Bun process was found after timeout.

The recovery-tool runner was then restricted to its synthetic `tests` directory
with automatic installation disabled. Separately scoped catalogue tests and
static builds passed inside the isolated worktrees. No historical test pass,
application correctness or operational safety is inferred from those runs.

Targeted final inspection found no unexpected dependency directories, source
artifacts or lockfile modifications in the recovery worktrees. The retained
historical lockfiles match the audited hashes; expected ignored catalogue
`dist/` output is separate. This confirms present snapshot state, not the absence
of transient module loading or external-cache side effects during the earlier
timed-out invocation. No additional home/cache scan was performed to speculate
about those unknowns.

## Exclusions and Privacy Changes

- Real environment configuration, installed dependencies, Next.js output,
  TypeScript build metadata and editor/AI tool state were excluded.
- Fixed Docker database configuration now requires explicit environment inputs.
  The Compose stack was not started; this is privacy sanitization, not deployment
  validation or a redesign of configuration handling.
- Personal admin/seed email selectors were replaced consistently with
  non-routable `example.invalid` addresses in migration source. These scripts
  were not executed and must not be used to configure real privileged accounts.
- Auth, token, payment, wallet, world and data implementation was retained.
  Public package attribution and safe placeholder documentation were preserved.
- No historical Git repositories, database dumps, private state or private
  recovery/audit reports were included. Original source files remain unchanged.

Heuristic scanning cannot guarantee absence of all private or restricted
material. Provider/dependency licenses and service terms continue to apply.
See [COPYRIGHT.md](../COPYRIGHT.md) and the [research log](../research/LOG.md).
