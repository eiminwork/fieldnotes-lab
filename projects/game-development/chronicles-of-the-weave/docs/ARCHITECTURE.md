# Chronicles of the Weave Architecture

## Evidence and Boundary

This is a static reconstruction prepared before source import. Java/Gradle and
Forge metadata establish intended platform versions, not a working build.
Minecraft, Forge internals and downloaded assets are outside the original-work
copyright claim. No game code was executed during reconstruction.

## Composition and Control Flow

```mermaid
flowchart LR
  I[Input and network packets] --> E[Server event handlers]
  E --> C[Spell and combat systems]
  C --> A[Atoms and SpellDNA]
  C --> P[Player capabilities]
  C --> W[World state and entities]
  P --> N[NBT persistence]
  W --> S[Saved world data]
  E --> O[Client synchronization]
```

[WeaveMod.java](../src/main/java/com/eotw/weave/WeaveMod.java) establishes mod
initialization/registration. Registry, event, capability, entity and network
packages separate integration concerns. A packet's presence is not proof of
authorization, validation or correct client/server ordering.

## Atoms and SpellDNA

[Atom.java](../src/main/java/com/eotw/weave/core/Atom.java) defines 24 fantasy
affinities, including elemental, life/death and conceptual atoms. Characters and
spells share this vocabulary; it is not a physical chemistry model.

[SpellDNA.java](../src/main/java/com/eotw/weave/core/SpellDNA.java) retains atom
fluencies, form, behavior, circle, usage XP and evolution/drift history. The
inspected evolution milestones are 100, 500 and 1,500 XP. Serialization supports
persistence, but no round-trip/cross-version test was run.

## Casting and Effects

[SpellCaster.java](../src/main/java/com/eotw/weave/magic/SpellCaster.java) checks
the selected spell, casting medium, resource availability and related fluency or
minigame conditions. The path consumes mana, executes effects and awards usage
or affinity progression. Exact balancing/correctness are not validated.

[ProjectileSpellEntity.java](../src/main/java/com/eotw/weave/entity/ProjectileSpellEntity.java)
contains homing, split, bounce and trail logic.
[SpellEffectApplicator.java](../src/main/java/com/eotw/weave/magic/SpellEffectApplicator.java)
maps affinity thresholds to rider effects such as burning, slowing, poison and
weakness. Not every declared form/behavior has an independently complete
implementation; multiple forms share projectile execution.

## Character Progression

[PlayerAuraData.java](../src/main/java/com/eotw/weave/capability/PlayerAuraData.java)
tracks strain, awakening, pool, rank and mode. Aura is not identical to mana:
it represents another progression/combat resource path.
[WeaponMasterySystem.java](../src/main/java/com/eotw/weave/magic/WeaponMasterySystem.java)
tracks weapon-specific proficiency, combo accumulation and finishers.
[Race.java](../src/main/java/com/eotw/weave/core/Race.java) supplies race/affinity
definitions and starter-related configuration. Descriptive passives are not
automatically proof that every effect is implemented.

## Persistence, Companions and World History

[ModEvents.java](../src/main/java/com/eotw/weave/event/ModEvents.java) integrates
player capabilities and game lifecycle events. NBT/capability data retain player
progression; saved world data retain global mechanics. Reload, death/clone and
network synchronization paths need actual compatibility tests.

[OfflineSimHandler.java](../src/main/java/com/eotw/weave/event/OfflineSimHandler.java)
performs catch-up from world-tick differences, capped at 24 simulated hours per
invocation. It does not keep a simulation running after Minecraft has shut down.
[SLPData.java](../src/main/java/com/eotw/weave/capability/SLPData.java) represents
legacy/reincarnation state, including the inspected 10% retention behavior.
[GlobalEventData.java](../src/main/java/com/eotw/weave/world/GlobalEventData.java)
stores global event timing and conditions.

## Trade-offs and Security Questions

A shared affinity system connects mechanics but also couples balancing and
serialization changes across many modules. Server/client separation, packet
trust, state invariants, save compatibility and resource limits require tests.
Offline catch-up and random progression need explicit reproducibility contracts
before outcomes can be evaluated scientifically. None is established by this
static diagram or preserved progress claims.
