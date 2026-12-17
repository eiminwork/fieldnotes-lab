<img src="../../../assets/readme/game-development.svg" alt="Fieldnotes Lab / Game Development: mechanics, worlds and their relationships" width="600">

<p><sub><a href="../../../README.md">Fieldnotes Lab</a> / <a href="../">Game Development</a> / Project notes</sub></p>

# Chronicles of the Weave

**Status: Archived.** Historical engineering work preserved for possible future
investigation, not a current development priority. Archived does not mean
completed, functional, production-ready, permanently abandoned or validated.

Recovered as a local source snapshot on **2026-12-13**, based on the separately
approved game-development category commit. No game code was built or executed.

## Overview and Original Objective

The historical directory named EOTW declares the project title Chronicles of the
Weave and mod ID `weave`. The original expansion of EOTW and original development
date are unknown. The source targets Minecraft 1.20.1, Forge 47.2.0 and Java 17.

The objective is a connected RPG framework inside Minecraft: composable magic,
character identity, mana/aura/martial progression, companions and persistent world
consequences. It is conventional Java game-system implementation, not an observed
LLM-driven narrative engine.

## Concepts and Architecture

- Twenty-four primordial atoms provide affinities shared by spells and characters.
- SpellDNA combines atom fluency, form, behavior, circle level and evolution state.
- Mana-based spellcasting, aura strain/awakening and weapon mastery form distinct
  but interacting progression paths.
- Forge capabilities, NBT and world-saved data represent persistent state.
- Event handlers and packets connect server gameplay to client synchronization.
- Companion catch-up, reincarnation/legacy and world events extend persistence.

See [architecture](docs/ARCHITECTURE.md) for relationships and source references.

## Observed Implementation and Unfinished Scope

Code exists for affinity definitions, SpellDNA serialization/progression, casting
checks, projectile behaviors, elemental effects, aura/mastery state, companions,
legacy and world-event data. This does not establish that the systems compile,
integrate or produce balanced gameplay.

The documented total-conversion ambition exceeds verified behavior. Several
forms share projectile dispatch, assets are unfinished, and some documented
timings disagree with tick-based code. See [limitations](docs/LIMITATIONS.md).

## Preserved Structure and Setup Boundary

The snapshot retains the Java package tree, Gradle declarations, authored
text resources, historical design/progress documents and applicable notices.
It does not flatten code into a cosmetic Fieldnotes-specific source layout.

| Path | Responsibility |
| --- | --- |
| `src/main/java/com/eotw/weave/core/` | Atoms, races and SpellDNA abstractions |
| `src/main/java/com/eotw/weave/magic/` | Casting, effects and mastery mechanics |
| `src/main/java/com/eotw/weave/capability/` | Persistent player progression data |
| `src/main/java/com/eotw/weave/entity/` | Spell entities and related behavior |
| `src/main/java/com/eotw/weave/event/` | Gameplay/lifecycle/catch-up handlers |
| `src/main/java/com/eotw/weave/world/` | Persistent world systems and events |
| `src/main/resources/` | Retained mod metadata and authored text resources; assets excluded |
| `build.gradle`, `gradle.properties`, `gradle/` | Original build declarations and wrapper properties |
| `PROGRESS.md`, `WEAVE_BUNDLE_COMPLETE.md` | Historical claims, not verified completion results |
| `docs/`, `research/` | Recovery architecture, limitations and evidence log |

Review `build.gradle`, `gradle.properties` and the wrapper properties before any
future build. Java/Forge/Gradle dependency resolution and compatible tooling were
not verified. The binary wrapper JAR is excluded; retained wrapper scripts alone
cannot supply a functioning wrapper. No JAR download or dependency installation
is authorized by this document. Excluded assets may leave missing resource
references and incomplete rendering.

No Minecraft launch, mod execution, Gradle task or project-specific test was run.
Fieldnotes catalogue tests validate metadata, not Minecraft compatibility.

## Rights and Third-party Components

Original contributions whose ownership is established remain All Rights
Reserved. The original [Forge/MDK license](LICENSE.txt), wrapper headers and
upstream changelog are retained unchanged. The included
[third-party notices](THIRD_PARTY_NOTICES.md) distinguish those materials from
original mod code; the full Apache-2.0 text accompanies the wrapper scripts.
No Minecraft binaries, downloaded game assets or wrapper JAR are bundled.

## Historical Evidence and Future Questions

The source and progress documents support reconstruction of mechanics, not a
complete development diary. Future work could test serialization round-trips,
progression invariants, packet trust boundaries, deterministic catch-up and
cross-system balance, after separate execution authorization.

AI assisted static inspection and this reconstruction. No unrecorded historical
sessions, dates, experiment results or exclusive human authorship are implied.
See [research log](research/LOG.md) and [copyright scope](COPYRIGHT.md).
