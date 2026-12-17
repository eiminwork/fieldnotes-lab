<img src="../../../assets/readme/applications.svg" alt="Fieldnotes Lab / Applications: tools and working implementations" width="600">

<p><sub><a href="../../../README.md">Fieldnotes Lab</a> / <a href="../">Applications</a> / Project notes</sub></p>

# Oracle

**Status: Archived.** Preserved as historical engineering work, not an active
development priority. Archived does not mean completed, functional,
production-ready, permanently abandoned, or experimentally validated.

## Overview and Original Objective

Oracle is an experimental generative fantasy RPG in which player actions become
illustrated comic panels in a persistent fictional world. The original concept
combines an open-ended character creator, an AI-assisted game master, character
progression and a continuing visual story rather than a conventional 3D client.
It is not related to Oracle Database as a product.

The [world bible](docs/WORLD_BIBLE.md) describes a Living Manhua Multiverse with
martial/cultivation, magical and modern/cyberpunk realms, plus a shared Tower.
This is design evidence, not proof of a functioning multiplayer world. Original
development dates and an authoritative development chronology are unknown.

## Technical Motivation and Stack

The central engineering problem is coordinating narrative consequences,
persistent state and visually consistent panels without paying for a new
diffusion image on every routine action. The prototype uses an npm workspace,
TypeScript, Next.js/React, Tailwind, Supabase integration, payment/credit code and
optional external narrative/image providers. SQL migration source and
Vitest-based tests are included. Dependencies were not installed in recovery.

## Architecture Summary

```mermaid
flowchart LR
  UI[Comic and character interface] --> API[Next routes and engine]
  API --> C[Character and capability context]
  C --> N[Narrative director]
  N --> R[Rendering router]
  R --> S[SVG composition]
  R --> G[External image generation]
  API --> W[Wallet and credit handling]
  API --> DB[Supabase persistence]
  API --> L[Death and legacy handling]
```

See [architecture](docs/ARCHITECTURE.md) for the actual module relationships and
the distinction between implemented paths and intended world behavior.

## Observed Implementation

- Character generation produces structured concepts, traits, appearance and a
  starting context; local generation is available in selected fallback paths.
- Action resolution combines character/location/recent-panel context with
  narrative output and database updates.
- Capability bundles describe action affordances, techniques, contextual options
  and status flags rather than exposing only numerical statistics.
- Three rendering tiers combine procedural SVG, premium Flux generation and
  a higher-tier consistency-oriented path.
- Canonical asset/pose/equipment composition seeks continuity between panels.
- Credit/wallet decisions are connected to tier selection and action handling.
- Database wrappers, world-time code, client state, polling/subscription paths,
  death/legacy descriptions and related service tests are present.

Static presence and wiring do not establish that these features work together
under real credentials, concurrency, provider failures or a live database.

## Planned or Incomplete Functionality

The design covers shared worlds, realms, social play, factions, economies,
long-lived history and character legacy. The full MMO-like experience is an
intention, not a result established by this recovery. Some scoring, regeneration,
pricing and deterministic-outcome claims differ between documents and code.
See [limitations](docs/LIMITATIONS.md).

## Preserved Workspace

| Path | Role |
| --- | --- |
| `package.json`, `package-lock.json` | Original root workspace declarations |
| `packages/oracle-engine/app/` | Next.js routes and player-facing application |
| `packages/oracle-engine/components/`, `context/`, `hooks/` | UI/state modules within that package |
| `packages/oracle-engine/lib/` | Types, authentication, database and integration adapters |
| `packages/oracle-engine/src/services/` | Narrative, rendering, credits, world and legacy services |
| `packages/oracle-engine/supabase/` | Historical SQL migration source; not executed |
| `docs/`, `implementation_plan.md` | Preserved design material and new recovery documentation |
| `research/LOG.md` | Reconstructed context and current recovery record |

The [original package README](packages/oracle-engine/README.md) is retained.
Its setup and completion claims must be interpreted alongside this recovery's
limitations, not treated as verified instructions or outcomes.

## Setup and Usage Boundaries

Preserve the workspace root when reviewing package scripts and dependency
versions; do not flatten the internal package into Fieldnotes' root package.
The [example environment](packages/oracle-engine/.env.example) is a reviewed
template, not active configuration. Any future local configuration must remain
private and outside the commit. External services require separately obtained
credentials and applicable provider accounts/terms.

Before reactivation, review the lockfiles, scripts, authentication boundaries,
schema and service requirements, then separately authorize installation and
execution in an isolated environment. No setup command, application launch,
database migration, payment request or model/image call was run here.

The preserved Docker Compose file now requires explicit `DATABASE_URL` and
`POSTGRES_PASSWORD` inputs instead of shipping a fixed credential. It was not
started or validated as a complete deployment recipe. Seed account addresses are
non-routable recovery examples; migration execution is not authorized by their
presence in the repository.

## Testing and Current Limits

The package contains Vitest configuration and tests for engine/support services,
rendering and wallet behavior. No historical test result is claimed. An overly
broad recovery-tool Bun test command traversed copied worktrees and timed out;
whether historical modules loaded could not be established. See the incident
record in the [limitations](docs/LIMITATIONS.md). Explicitly scoped Fieldnotes
catalogue tests validate metadata/site integration only, not this application.
See [limitations](docs/LIMITATIONS.md) for correctness, security and external
dependency boundaries.

## Future Engineering Questions

Potential investigations include transactional credit charging, reproducible
action resolution, image-quality evaluation using actual images, visual
continuity measurement, schema compatibility and concurrent shared-world state.
They are future questions, not completed recovery work.

## Historical Provenance and Rights

Recovered as a clean source snapshot on **2026-12-13**. Original workspace,
auth/token/payment/wallet code, tests and relevant documentation were preserved.
Private environment state, dependencies and build output were excluded. Fixed
database configuration and private seed addresses were sanitized in the copy
only; the original project remains unchanged.

AI assisted static inspection, reconstruction and documentation. No exclusive
human authorship of every implementation detail is implied. See the
[recovery log](research/LOG.md) and [copyright notice](COPYRIGHT.md). Original
contributions whose ownership is established are All Rights Reserved; existing
third-party rights, applicable law and GitHub's Terms of Service are preserved.
