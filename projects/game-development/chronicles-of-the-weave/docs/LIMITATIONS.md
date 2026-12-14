# Limitations and Recovery Boundaries

## Confirmed Observations

- Several forms in SpellCaster share projectile dispatch rather than independent
  form-specific execution.
- Historical progress documentation lists unfinished textures, sounds and models.
- The inspected Weave Fracture interval is `72,000 * 30` ticks: about 30 hours at
  20 TPS, not 30 real days as stated in associated wording.
- Companion catch-up uses elapsed world ticks and a per-invocation cap; it is not
  a continuously running simulation while the game is stopped.
- Build metadata targets Minecraft 1.20.1/Java 17/Forge, but no build or runtime
  compatibility result was produced during recovery.

## Potential Concerns and Unverified Features

Mana/aura progression invariants, affinity balance, composite effects, packet
authorization, client/server ordering, save migrations, reincarnation and
cross-system interactions require behavioral tests. Code and UI/feature names
do not establish that every documented mechanic is complete. No gameplay,
security exploit, balance study or performance result was reproduced here.

## Recovery Exclusions

Runtime/game saves, build output, Gradle caches, generated resources, editor/AI
state, binary wrapper JAR and unapproved assets are excluded from the source
snapshot. Missing assets may produce broken resource references. Wrapper scripts
without their JAR are not an executable setup recipe. Nothing was downloaded to
fill those gaps.

The project branch uses the approved category commit as its prerequisite; it
does not contain either unrelated historical project. The shared repository
copyright policy is prepared separately and should be integrated first.

## Rights Boundary

The original mod declares All Rights Reserved. Its bundled Forge/MDK license,
wrapper notices and third-party changelog must not be relabeled as original
proprietary work. The original license/changelog and wrapper headers were
preserved, and the full Apache-2.0 text was added for wrapper redistribution.
A copyright preference
cannot override another party's grant or claim exclusive rights to unestablished
AI/collaborative material. Excluded asset rights remain unestablished.

See [third-party notices](../THIRD_PARTY_NOTICES.md). The bounded recovery does
not establish rights to excluded assets or guarantee future binary distribution
compliance. Do not infer Minecraft or Forge trademark rights from source access.

## Validation Boundary

No Gradle build, historical test, Minecraft launch, dependency installation or
mod execution was performed. Metadata/category validation is not game validation.
Archived is a developer-confirmed scheduling decision, not a quality guarantee.
