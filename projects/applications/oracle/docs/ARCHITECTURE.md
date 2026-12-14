# Oracle Architecture

## Evidence and Boundaries

This is a static architectural reconstruction of the preserved workspace, not a
live-service or gameplay validation. The world bible describes intentions;
code references below describe observed mechanisms. Neither establishes that
the complete game operates as designed.

The system boundary includes a Next.js client/server application, service-layer
orchestration and adapters to Supabase, narrative/image providers and payment
infrastructure. Provider internals and database contents are outside the snapshot.

## Workspace and Interaction Layer

The root [package manifest](../package.json) retains the original workspace.
[The application package](../packages/oracle-engine/package.json) contains
Next/React, shared types and Vitest tooling. The
[application page](../packages/oracle-engine/app/page.tsx) and
[story hook](../packages/oracle-engine/hooks/useStory.ts) connect character
creation, actions and panels to client state. Polling and Supabase Realtime paths
are present; no claim is made that every intended multiplayer interaction works.

## Narrative and Character Generation

[narrative-director.ts](../packages/oracle-engine/src/services/narrative-director.ts)
builds structured prompts/context and provider requests. Character generation
can select configured external providers and local fallback generation. Action
resolution has its own provider/fallback path; fallback coverage is not a
guarantee that the entire application works without external configuration.

Generated character descriptions carry species, traits, appearance and starting
context. Capability bundles organize usable abilities, learned techniques,
contextual options and condition flags. Narrative continuity uses stored/current
character state and recent panels. Structured output handling still needs live
evaluation for malformed responses and adversarial content.

## Action Control Flow

```mermaid
sequenceDiagram
  participant P as Player interface
  participant E as OracleEngine
  participant W as Credits and routing
  participant N as Narrative director
  participant R as Renderer
  participant D as Persistence
  P->>E: Action and character context
  E->>D: Read player, character, location and history
  E->>W: Classify action, select tier, charge credits
  E->>N: Resolve narrative consequences
  N-->>E: Outcome and state changes
  E->>R: Produce panel
  E->>D: Store panel and updated state
  E-->>P: Result and panel
```

[oracle-engine.ts](../packages/oracle-engine/src/services/oracle-engine.ts) is
the central coordinator. Its inspected action path reads player/character/cell
state, checks the action, selects and charges a tier, obtains narrative and image
output, updates capabilities/conditions/history and stores the panel. Death
handling is called where the outcome requires it.

These are multiple service/database operations. A sequence diagram is not
evidence of an atomic transaction or a guaranteed refund/idempotency strategy.

## Rendering and Visual Continuity

[smart-router.ts](../packages/oracle-engine/src/services/rendering/smart-router.ts)
selects among three intended quality/cost tiers:

| Tier | Observed/Declared Mechanism | Motivation |
| --- | --- | --- |
| Standard | [SVG composer](../packages/oracle-engine/src/services/rendering/svg-composer.ts) | Cheap, fast routine panels |
| Premium | External Flux generation through rendering integrations | More significant scenes |
| Masterpiece | Higher-tier generation and consistency-oriented handling | Canonical/major visual changes |

The [canonical asset registry](../packages/oracle-engine/src/services/rendering/canonical-asset-registry.ts)
provides procedural poses, equipment and backgrounds. The composer layers
background, character, equipment, atmosphere, lighting, caption and Live Trace
filtering into an SVG data URL. Identity/appearance inputs help repeat visual
choices; an ID-based procedure is not a measured guarantee of artistic quality.

[visual-forge.ts](../packages/oracle-engine/src/services/visual-forge.ts) is part
of the external image-generation boundary. Routing considers significance,
balance, visual changes and limits. It also contains random decisions, so the
architecture is not wholly deterministic.

[aesthetic-scorer.ts](../packages/oracle-engine/src/services/aesthetic-scorer.ts)
uses prompt/provider metadata and heuristics in the inspected implementation.
It is not an independent vision model assessing rendered pixels. The engine's
below-threshold path does not establish a complete regeneration workflow.

## Credits, Payments and Failure Handling

The [wallet service](../packages/oracle-engine/src/services/wallet/wallet-service.ts)
and integration code represent tier-dependent balances and charges. Payment
provider references and credit purchase paths exist in the application, but
payments, webhooks, balance reconciliation and authorization were not exercised.

Charging before downstream generation introduces failure-ordering questions.
Transactional consistency, duplicate requests, refunds and concurrency need
separate review rather than assuming that a working single action would prove
the economy correct.

## Persistence, World State and Legacy

[lib/db.ts](../packages/oracle-engine/lib/db.ts) adapts Supabase queries to the
service-facing interface. Tables include players, characters, sessions, cells,
panels, credit transactions, world state and legacy-related records. The wrapper
also has placeholder behavior, such as a dummy return in `execute`; it should not
be assumed to implement a general SQL execution contract.

SQL under [supabase](../packages/oracle-engine/supabase/) is source material, not
an applied or verified database state. Private admin/seed addresses were replaced
with consistent non-routable examples in the imported copy.

[world-clock.ts](../packages/oracle-engine/src/services/world-clock.ts) handles
world-time concepts. [death-legacy-handler.ts](../packages/oracle-engine/src/services/death-legacy-handler.ts)
builds final-panel and legacy/grave/heirloom descriptions. The world bible's
Eternal Library and accumulating history are broader intentions; the presence of
a handler is not proof of the complete persistent social world.

## Security and Architectural Trade-offs

Authentication, token handling, database access and payment/wallet implementation
were retained rather than treated as sensitive records. They remain security
boundaries needing actual authorization and configuration tests. Token-shaped
code is not itself a leaked token.

External generation adds latency, availability, cost, data-disclosure and
prompt-injection concerns. Generated narrative/image data must remain untrusted.
SVG composition reduces per-action external generation but creates a separate
rendering path whose appearance/behavior may differ from generated images.

See [limitations](LIMITATIONS.md) and [recovery log](../research/LOG.md).
