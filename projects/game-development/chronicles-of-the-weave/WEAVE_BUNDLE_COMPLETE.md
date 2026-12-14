# CHRONICLES OF THE WEAVE — COMPLETE BUNDLE DOCUMENT

*Total Conversion RPG Framework for Minecraft Forge 1.20.1*

---

## TABLE OF CONTENTS
1. [Core Philosophy](#1-core-philosophy)
2. [Atom System](#2-atom-system)
3. [Magic System](#3-magic-system)
4. [Aura System](#4-aura-system)
5. [Martial Arts System](#5-martial-arts-system)
6. [Race System](#6-race-system)
7. [Rarity System](#7-rarity-system)
8. [Enemy System](#8-enemy-system)
9. [Pet System](#9-pet-system)
10. [NPC Companion System](#10-npc-companion-system)
11. [Faction System](#11-faction-system)
12. [World Systems](#12-world-systems)
13. [Endgame Systems](#13-endgame-systems)
14. [Item & Equipment System](#14-item--equipment-system)
15. [Progression Web](#15-progression-web)
16. [External Mod Dependencies](#16-external-mod-dependencies)
17. [Full Implementation Plan](#17-full-implementation-plan)

---

## 1. CORE PHILOSOPHY

### The Three Pillars of Design

1. **Numbers are invisible; feelings are visible**
   - Never show raw numbers (no +5 FIRE, no "you gained 0.004")
   - Show particle colours, screen flashes, chat whispers, growing auras
   - "Your fire burns hotter" instead of "+0.01 Fire fluency"

2. **Determinism over RNG**
   - Conditions met = guaranteed success
   - RNG only for WHICH option appears (evolution choices, loot tables, tome generation)
   - Never: "5% chance to succeed." Always: "If all 4 conditions met, 100% success."

3. **World Persists Without You**
   - NPCs adventure offline
   - Colonies grow while you're logged out
   - Factions drift based on simulated events
   - Moon phases turn regardless of player presence
   - When you log back in, the world feels lived-in

### The Core Loop

```
Combat → Strain → Aura Awakening + Evolution → Stronger Spells
                                                      ↓
                                          Harder Enemies
                                                      ↓
                                          Rarity Discoveries
                                                      ↓
                                          Reincarnation → Legacy
                                                      ↓
                                          World Population grows
```

### Three Parallel Power Systems

| System | Resource | Identity | Weakness |
|--------|----------|----------|----------|
| **MAGIC** | Mana | Ranged, AoE, utility, complex effects, high versatility | Costs mana, needs grimoire prep, minigames for high circles |
| **AURA** | Aura Pool | Melee amplifier, self-buff, tank, aggressive mobility | Pool depletes, needs proximity, linear rank progression |
| **MARTIAL** | Stamina + Combo | Weapon-focused, skill-based combos, precise timing | No range, needs weapon, combo resets on damage taken |

**You can invest in 1, 2, or 3.** Each is independently viable. Hybrid builds are stronger but harder to manage.

---

## 2. ATOM SYSTEM

### The 24 Primordial Atoms

Atoms are the DNA of every system. Everything (spells, races, biomes, weather, enemies, pets, items) uses atoms.

| # | Atom | Color | Opposition | Category |
|---|------|-------|------------|----------|
| 1 | FIRE | #FF4500 | Water, Ice | Elemental |
| 2 | WATER | #1E90FF | Fire | Elemental |
| 3 | EARTH | #8B4513 | — | Elemental |
| 4 | AIR | #F0F8FF | — | Elemental |
| 5 | LIGHT | #FFFFE0 | Shadow, Void | Elemental |
| 6 | SHADOW | #2F4F4F | Light, Radiant | Elemental |
| 7 | LIFE | #32CD32 | Death | Vital |
| 8 | DEATH | #696969 | Life | Vital |
| 9 | WOOD | #228B22 | — | Elemental |
| 10 | THUNDER | #FFD700 | — | Elemental |
| 11 | BLOOD | #8B0000 | — | Vital |
| 12 | VOID | #4B0082 | Spirit, Light, Life | Transcendent |
| 13 | ORDER | #D3D3D3 | Chaos | Transcendent |
| 14 | CHAOS | #800080 | Order | Transcendent |
| 15 | TIME | #00CED1 | — | Transcendent |
| 16 | SPACE | #483D8B | — | Transcendent |
| 17 | MIND | #DA70D6 | — | Vital |
| 18 | BODY | #CD853F | — | Vital |
| 19 | SPIRIT | #E6E6FA | Void | Vital |
| 20 | METAL | #B0C4DE | — | Elemental |
| 21 | ICE | #00FFFF | Fire | Elemental |
| 22 | POISON | #9400D3 | Life | Vital |
| 23 | CRYSTAL | #E0FFFF | — | Elemental |
| 24 | RADIANT | #FFFAF0 | Shadow | Elemental |

### Atom Mechanics

**Opposition (sealOpposingAtoms):**
- Opposition atoms (e.g. FIRE↔WATER) cannot both be above 30% in any single entity/player/spell
- When an opposition atom exceeds 30%, the other is clamped below 30%
- Opposing atoms create a "sealed" Set — any increase to one automatically reduces the other proportionally

**Attraction Pairs (both >30%):**
When two attraction-paired atoms both exceed 30%, they reinforce each other at +0.002/hour:
- `FIRE ↔ LIGHT` (warmth)
- `WATER ↔ ICE` (frost)
- `LIFE ↔ EARTH` (growth)
- `DEATH ↔ SHADOW` (decay)
- `THUNDER ↔ AIR` (storm)
- `MIND ↔ SPIRIT` (soul)
- `BLOOD ↔ BODY` (flesh)
- `TIME ↔ SPACE` (reality)
- `ORDER ↔ CRYSTAL` (structure)
- `CHAOS ↔ VOID` (entropy)

**Repel Pairs (both >30%):**
When repel-paired atoms both exceed 30%, they weaken each other at -0.001/hour:
- `FIRE ↔ ICE` (opposing elements)
- `LIGHT ↔ SHADOW` (eternal opposition)
- `LIFE ↔ DEATH` (cycle)
- `ORDER ↔ CHAOS` (balance)
- `SPIRIT ↔ VOID` (existence)
- `WATER ↔ EARTH` (erosion)
- `FIRE ↔ WATER` (extinction)

### Player Atom Fluency

Each player has a `Map<Atom, Float>` (0.0 to 1.0 per atom). This is their personal attunement.

**Ways to gain fluency:**
- Standing in a biome (10 min = +0.001 to biome's atoms)
- Using spells containing that atom (+0.0005 per cast)
- Eating consumables with atom affinities
- Killing entities with that atom affinity (+0.001-0.005)
- Wearing armor with that atom scaling (+0.0001/tick)
- Attraction pairs reinforcing each other
- Weave Fractures (+0.10 to all atoms during event)

**Maximum:**
- No atom can exceed 1.0 (100%)
- Total across all atoms cannot exceed 6.0 (enforced scarcity)
- Race caps modify maximums per atom

### Per-Chunk Atom Data (ChunkAtomData)

Every chunk has a `Map<Atom, Float>` (0-100 concentration). This is separate from player fluency.

**What affects chunk concentration:**
- Biome defaults (JSON configured)
- Player spells cast in the chunk
- Weather events
- Creature presence (herbivores add LIFE, predators add DEATH)
- Atom Wells (can be placed by players - slowly shift toward well's atom)
- Rarity death effects (Mythic+ leave permanent atom scars)
- Weave Fractures (massive global spike)
- Time (slowly drifts toward biome baseline)

**What chunk concentration affects:**
- Weather type probability
- Enemy spawn composition
- Biome secondary effects on players
- Boss atom composition (procedural bosses use chunk atoms)
- Atom Well localization
- Spell damage bonuses (matching biome = +20%)

---

## 3. MAGIC SYSTEM

### Overview

Magic is the most versatile system, with 30 forms × 22 behaviors × 24 atoms × 6 atom slots = effectively infinite combinations.

### Resources

**Mana:**
- Base pool: 100 at Circle 1, scales with Circle progression
- MIND pillar increases max mana (+1 per MIND XP, soft-cap at 75)
- Race: races with `hasManaHeart=false` (Orc, Beastfolk, Giantkin, Automaton) have 0 base mana
- Regeneration: base 5/second, increased by Aura DEFENSE mode (another reason to invest in aura)

**Insight:**
- Currency for studying tomes and purchasing grimoir upgrades
- Earned from: leveling (+5), spell discovery (+20), evolution (+50), boss kills (+100)
- Spent on: tome research, grimoir upgrades, spell slot unlocks

### Atom Slots

Spells have 1-6 atom slots, unlocked by Magic Circle level:
- Circle 1: 1 slot
- Circle 2-3: 2 slots
- Circle 4-5: 3 slots  
- Circle 6: 4 slots
- Circle 7: 5-6 slots (last slot requires special unlock)

Each slot holds one atom at a fluency percentage (0-100%). The atom ratio determines:
- Color (RGB blending of all atoms weighted by fluency)
- Damage type (dominant atom = primary, secondary = rider)
- Particle effects (each atom adds its signature particles)

### Forms (30 total)

Forms determine the spell's shape and behavior. Each has:
- `damageMultiplier` (scales damage)
- `baseMana` (base cost, multiplied by circle's `manaMultiplier`)
- `unlockCircle` (minimum circle needed)
- `duration` (how long the effect persists in ticks)
- `atomRequirements` (Map<Atom, Float> — minimum fluency needed)

#### Damage Forms (7)

| Form | Visual | Damage× | Base Mana | Circle | Atom Req | Duration |
|------|--------|---------|-----------|--------|----------|----------|
| PROJECTILE | Flying orb with trail | 1.0× | 10 | 1 | None | Instant |
| BEAM | Continuous hitscan ray | 1.3× | 14/sec | 2 | None | Channel |
| BURST | Expanding sphere from caster | 0.8× | 16 | 2 | None | Instant |
| ZONE | Ground-targeted area disc | 0.4×/tick | 18 | 3 | None | 80 ticks |
| AURA | Pulsing field around caster | 0.3×/tick | 20 | 3 | None | 60 ticks |
| SUMMON | Spawns temp creature that fights | 0.5×(pet) | 22 | 4 | LIFE/DEATH/SHADOW > 50% | 200 ticks |
| MORPH | Transforms caster, melee gains element | 0.6× (melee) | 15 | 4 | BODY > 50% | 100 ticks |

#### Utility Forms (23)

| Form | Effect | Base Mana | Circle | Atom Req | Duration |
|------|--------|-----------|--------|----------|----------|
| LIGHT | Creates floating light source | 5 | 1 | LIGHT > 30% | 6000 ticks (5min) |
| HEAL | Heals target entity | 20 | 2 | LIFE > 40% | Instant |
| SHIELD | Absorbs damage for duration | 15 | 2 | EARTH/METAL/LIGHT/CRYSTAL/ICE > 40% | 160 ticks |
| BOND | Tethers two entities, shares damage/healing | 25 | 3 | SPIRIT > 50% | Channel |
| MEND | Repairs items/blocks slowly | 10 | 3 | ORDER > 40% | 40 ticks |
| TELEKINESIS | Pulls/pushes items, chests, entities | 15 | 3 | SPACE > 50% | Channel |
| CLEANSE | Removes negative effects | 20 | 3 | RADIANT/LIFE > 40% | Instant |
| SENSE | Highlights specific blocks/entities through walls | 12 | 4 | MIND > 50% | 200 ticks |
| WALL | Creates barrier of atom-colored material | 25 | 4 | EARTH/ICE/CRYSTAL > 40% | 300 ticks (TOME) |
| TELEPORT | Caster blinks to target location | 30 | 4 | SPACE > 60% | Instant (TOME) |
| CHAIN | Spell jumps between linked targets | 22 | 4 | THUNDER > 40% | Variable (TOME) |
| MINE | Places proximity-triggered trap | 15 | 3 | ANY > 30% | Until triggered (TOME) |
| RING | Expanding ring from caster | 18 | 3 | None | Instant (TOME) |
| PILLAR | Column erupts from ground | 28 | 4 | EARTH > 50% | 40 ticks (TOME) |
| ORBIT | Projectiles orbit caster, auto-fire | 20/sec | 4 | ANY > 30% | Channel (TOME) |
| TORNADO | Spinning vortex pulls enemies | 25/sec | 5 | AIR > 60% | Channel (TOME) |
| CLONE | Creates decoy that mimics spells | 35 | 5 | SHADOW/SPACE > 60% | 100 ticks (TOME: EPIC) |
| WARP | Swaps positions of two entities | 40 | 5 | SPACE > 70% | Instant (TOME: EPIC) |
| TIME_STOP | Freezes entities in zone briefly | 50 | 6 | TIME > 70% | 40 ticks (TOME: MYTHIC) |
| GRAVITY_WELL | Pulls everything toward a point | 45 | 6 | VOID > 70% | 60 ticks (TOME: MYTHIC) |
| RESURRECT | Revives dead player/pet | ALL mana + 50% HP | 7 | LIFE > 80% + SPIRIT > 60% | 100 tick channel (TOME: LEGENDARY) |
| TRANSMUTE | Converts blocks/items into other materials | 30 | 5 | METAL > 50% + ORDER > 40% | Instant (TOME: EPIC) |
| POCKET | Opens temporary pocket dimension shelter | 40/sec | 6 | SPACE > 80% + VOID > 60% | Channel (TOME: MYTHIC) |

**Atom failure for utility forms:**
If a utility form's atom requirement is not met, the spell partially fails:
- HEAL: heals 1 HP instead of normal amount
- SHIELD: has 1 HP, breaks on first hit
- TELEPORT: blinks 2 blocks instead of target
- TIME_STOP: slows instead of freezes (50% slow)
- RESURRECT: fails but still costs 50% mana
- TRANSMUTE: converts random blocks instead of targeted

### Behaviors (22 total)

Behaviors modify how a form works. They are extra "modifiers" applied to the form.

| Behavior | Effect | Atom Req | Damage× | Mana× | Unlock |
|----------|--------|----------|---------|-------|--------|
| DIRECT | Straight line trajectory | None | 1.0× | 1.0× | Free |
| LINGER | Slow projectile, leaves damage trail | None | 0.7× | 1.3× | Free |
| HOMING | Curves toward nearest target | AIR/SPIRIT > 20% | 0.9× | 1.2× | 50 kills |
| BOUNCE | Ricochets off surfaces 3× | METAL > 20% | 0.8× | 1.2× | 75 kills |
| SPLIT | Divides into 3-7 on impact | CHAOS > 20% | 0.6× | 1.5× | 100 kills |
| PIERCE | Goes through enemies | ANY > 30% | 0.8× | 1.3× | TOME: UNCOMMON |
| BOOMERANG | Returns to caster if it misses | AIR > 30% | 0.9× | 1.1× | TOME: UNCOMMON |
| DELAY | Holds in place, triggers on proximity | TIME > 30% | 1.2× | 1.4× | TOME: UNCOMMON |
| PERSIST | Effect stays after channeling stops | ORDER > 40% | 0.7× | 0.8× | TOME: RARE |
| ABSORB | Heals caster for % of damage/healing | BLOOD > 40% | 0.9× | 1.3× | TOME: RARE |
| PHASE | Ignores walls and blocks | SPACE > 50% | 0.8× | 1.4× | TOME: RARE |
| VORTEX | Pulls enemies toward impact center | VOID > 50% | 0.7× | 1.3× | TOME: RARE |
| MARK | Applies sigil. Next hit does +50% | MIND > 50% | 0.6× | 1.5× | TOME: RARE |
| RECURSE | On hit, recasts at 50% power (chains 3×) | CHAOS > 50% | 0.5× | 2.0× | TOME: EPIC |
| MIRROR | Creates 2 copies that also cast | WATER > 60% | 0.5× | 2.5× | TOME: EPIC |
| SWARM | Splits into 20 tiny projectiles | POISON > 50% | 0.3× | 1.8× | TOME: EPIC |
| VOLATILE | On expiration/detonation, explodes | FIRE > 60% | 1.5× (explosion) | 1.3× | TOME: RARE |
| ECHO | On hit, same spell casts again from target | SPACE > 60% | 0.4× | 2.0× | TOME: EPIC |
| SOULBOUND | Spell persists after switching items, costs 2 HP/tick | SPIRIT > 70% | 1.0× | 0.5× | TOME: MYTHIC |
| CONDUIT | Spell spreads to all marked enemies instantly | THUNDER > 70% | 0.7× | 2.0× | TOME: MYTHIC |
| PARADOX | Spell persists in timeline twice (past + present) | TIME > 80% | 0.5× | 3.0× | TOME: LEGENDARY |
| OMEGA | Casts ALL grimoire spells simultaneously | ALL 24 atoms > 30% | N/A (all spells) | All mana | TOME: COSMIC (BOSS DROP) |

### Tome System

Spell Tomes are items that teach new forms and behaviors. They are NOT consumed on reading — they are studied.

**Tome Rarity Distribution:**
| Type | Rarity | Where Found | Study Time | Insight Cost |
|------|--------|-------------|------------|--------------|
| WALL | Rare | Dungeon chests | 1 hour | 50 |
| TELEPORT | Rare | Faction city vendors (Honoured+) | 2 hours | 100 |
| CHAIN | Rare | Thunderstorm kills | 1 hour | 50 |
| MINE | Uncommon | Villager trades | 10 min | 20 |
| RING | Uncommon | Any chest | 10 min | 20 |
| PILLAR | Rare | Mountain temples | 2 hours | 75 |
| ORBIT | Rare | End cities | 3 hours | 100 |
| TORNADO | Rare | Desert pyramids, stormy biomes | 2 hours | 75 |
| CLONE | Epic | Stronghold libraries | 6 hours | 250 |
| WARP | Epic | Ocean monuments | 4 hours | 200 |
| TRANSMUTE | Epic | Deep dark cities | 5 hours | 200 |
| POCKET | Mythic | End city ships | 12 hours | 500 |
| TIME_STOP | Mythic | Ancient cities | 16 hours | 600 |
| GRAVITY_WELL | Mythic | Nether fortresses (rare) | 14 hours | 550 |
| RESURRECT | Legendary | Boss drops (3% chance) | 36 hours | 2000 |
| OMEGA | Cosmic | Cosmic Boss only | 72 hours | 10000 |

**Study System:**
1. Player places a Spell Tome in the **Weave Library** UI
2. A study timer begins (real-time, persists through logout)
3. During study, the tome cannot be used (it's in the library slot)
4. When study completes, the player permanently learns the form/behavior
5. The tome can be kept (as a trophy) or consumed to regain 50% Insight
6. Multiple players can study from the same tome if placed in a shared library (colony building)

**Empty Tomes:**
- Craftable from paper + leather + 3 crystal shards
- Allow players to create copies of forms/behaviors they already know
- But at great cost: 500 Insight + 72 hour study time
- This enables player-to-player teaching

### Composite Effects (Spell Interactions)

When a spell contains atom pairs that cross specific fluency thresholds, composite effects trigger:

| Composite | Atoms Required | Effect | Visual |
|-----------|---------------|--------|--------|
| EMPERWIND | FIRE > 60% + AIR > 60% | +25% damage, swirling vortex | Orange-white spiral, ember particles |
| GLACIAL TIDE | ICE > 60% + WATER > 60% | +20% slow, frost trail | Blue-white wave, frost crystals form |
| NECROTIC BLOOM | DEATH > 60% + LIFE > 60% | DoT + heal hybrid, decaying petals | Purple-green glow |
| STARFALL | LIGHT > 60% + CRYSTAL > 60% | +15% damage, area brightens | Golden-white cascade like falling stars |
| SHADOWSTEP | SHADOW > 60% + SPACE > 60% | Teleports instead of travelling | Afterimages, no travel time |
| VOIDTEAR | VOID > 60% + CHAOS > 60% | +30% damage, ignores 10% armor | Purple-black dimensional tear |
| THUNDERCLAP | THUNDER > 60% + AIR > 60% | Chain lightning on hit | Yellow-white arcs to nearby enemies |
| BLOODMOON | BLOOD > 60% + DEATH > 40% | Lifesteal +20% of damage | Red mist flows to caster |
| IRONWILL | METAL > 60% + ORDER > 50% | +20% armor penetration | Metallic sheen on projectile |
| TIMESPLIT | TIME > 60% + SPACE > 60% | Projectile duplicates mid-flight | Afterimage trail shows duplicates |
| WILDFLAME | FIRE > 60% + WOOD > 40% | Spreads to nearby flammable blocks | Fire spreads rapidly |
| STONEWARD | EARTH > 60% + BODY > 40% | Caster gains temporary armor buff | Stone-like skin overlay |
| MINDWARP | MIND > 60% + CHAOS > 40% | Confused enemies attack each other | Purple swirl on enemy heads |
| RADIANT_BURST | RADIANT > 60% + LIGHT > 50% | AoE blind + damage | Brilliant white flash |
| POISONCLOUD | POISON > 60% + AIR > 40% | Lingering poison AoE | Green mist cloud |
| SOULFLAY | SPIRIT > 60% + DEATH > 50% | Reduces enemy max HP temporarily | Ghostly scythe animation |

### Composite Discovery Tiers

| Tier | Rarity | Requirement | Effect Count |
|------|--------|-------------|-------------|
| 1 | Common | Both atoms > 60% | 1 effect |
| 2 | Rare | Both atoms > 70% + matching biome | 2 effects |
| 3 | Epic | Both atoms > 80% + matching moon phase | 3 effects |
| 4 | Legendary | 3 atoms > 75% during Weave Fractures | 4 effects + permanent discovery |
| 5 | COSMIC (Omnibus) | All 24 atoms > 50% (nearly impossible due to opposition) | All composite effects simultaneously |

### Spell Casting Process

1. **Medium Check**: Player must hold a valid casting medium (Grimoire, Wand, Orb, Tome, Crystal, Bloodstone)
2. **Circle Check**: Spell's circle must be ≤ player's unlocked circle
3. **Mana Check**: Player must have mana ≥ spell's total cost (base × circle multiplier × behavior multiplier)
4. **Atom Check**: Player's atom fluency must be ≥ the spell's atom requirements
5. **Minigame**: For Circle 2+, a minigame plays (Rhythm/Pattern/Routing). Success = cast succeeds, failure = lose a life (3 lives, on 0 = cast fails but no mana lost)
6. **Cast**: Projectile/effect spawns, mana is deducted
7. **Post-Cast**: XP gained, atom drift checked, evolution milestones checked

### Evolution (Per-Spell)

Each spell has 3 evolution milestones at 100, 500, and 1500 usageXP:

| Evolution | Choice 1 | Choice 2 | Choice 3 |
|-----------|----------|----------|----------|
| 1st (100 XP) | AMPLIFY: +20% dominant atom | TRANSFORM: Gain a new atom at 30% | DRIFT: Permanently attune to current biome |
| 2nd (500 XP) | SHARPEN: +15% damage | WIDEN: +20% AoE | DEEPEN: +20% slow/stun duration |
| 3rd (1500 XP) | MASTERY: Form becomes instant-cast no minigame | LEGACY: Spell becomes teachable (can make tomes) | SENTIENCE: Spell gains AI (auto-casts when conditions met, if Cosmic) |

### Spell Drift

Every 50 casts in a biome, the spell's atoms shift by +0.002 toward the biome's dominant atoms:
- A fire spell used frequently in the ocean will slowly gain WATER
- A generic spell used in a desert will gain FIRE
- This creates unique, location-personalized spells
- Drift can be intentionally directed by seeking specific biomes

### Magic Circle Progression

| Circle | Unlock Condition | Max Atom Slots | Circle Damage× | Circle Mana× | Minigame Type | Difficulty |
|--------|-----------------|----------------|----------------|--------------|---------------|------------|
| 1 | Starter | 1 | 1.0× | 1.0× | — (auto-cast) | 0 |
| 2 | All atoms total > 0.30 | 2 | 1.6× | 1.1× | Rhythm | 3 |
| 3 | One atom > 0.50 | 2 | 2.5× | 1.2× | Pattern | 4 |
| 4 | Two atoms > 0.50 | 3 | 4.0× | 1.4× | Routing | 5 |
| 5 | One atom > 0.75 | 3 | 6.5× | 1.6× | Rhythm | 6 |
| 6 | Four atoms > 0.50 | 4 | 10.0× | 2.0× | Pattern | 7 |
| 7 | One atom > 0.90 | 5 (+1 special) | 18.0× | 3.0× | Routing | 9 |

### Grimoire (Spell Manager)

The Grimoire screen allows:
- 12 spell slots (unlocked by Insight)
- Per-slot: atom selection, form selection, behavior selection
- Evolution milestone display
- Spell naming (player-named, visible in tooltip)
- Insight spending (upgrades)
- Composite discovery log

**Insight Purchases:**
| Upgrade | Cost | Effect |
|---------|------|--------|
| Fire Penetration | 50 | Fire spells ignore 10% armor |
| Summon Duration | 75 | Summons last 50% longer |
| Beam Pierce | 100 | Beams pierce 2 extra enemies |
| Zone Size | 60 | Zones are +25% radius |
| Aura Radius | 80 | Aura pulses are +20% radius |
| Spell Slot +1 | 200 | Grimoire holds 13 spells |
| Minigame Skip | 500 | Circle 3-4 spells skip minigame |
| Second Grimoire | 1000 | Can carry a second Grimoire for 13 more slots |
| Spell Copy | 300 | Copy a spell to another slot |

---

## 4. AURA SYSTEM

### Overview

Aura is the power of **strain**. Every hit you take, every hit you deal, every spell you cast generates strain. When strain passes thresholds and your aura pool is full, you rank up. Aura is the melee/tank parallel to magic.

### Core Resources

**Strain:**
- Earned from: dealing damage (+5 per hit), taking damage (+10 per hit), casting spells (+2 per cast)
- Strain never decreases (permanent progression)
- Thresholds determine rank-ups

**Aura Pool:**
- Size determined by rank
- Regenerates at `rank.getRegenPerSec()` per second
- Depleted by: aura techniques, OFFENSE mode (5 per hit dealt), DEFENSE mode (10 per hit taken)
- If pool reaches 0: aura techniques cannot be used, mode bonuses disabled
- Pool recovers to 100% after 10 seconds of not taking damage

**Rank-Up Condition:**
`lifetimeStrain >= rank.strainNeeded AND currentPool >= rank.poolSize`
Both must be met. If pool is low but strain is high, you have to recharge first.

### Aura Ranks (7)

| Rank | Strain Needed | Pool Size | Regen/sec | OFFENSE Bonus | DEFENSE Reduction | Unlock |
|------|--------------|-----------|-----------|---------------|-------------------|--------|
| MORTAL | 0 | 100 | 1.0/sec | 0% | 0% | Automatic |
| IRON | 5,000 | 150 | 1.5/sec | +10% damage | -10% incoming | Automatic |
| BRONZE | 15,000 | 220 | 2.2/sec | +22% damage | -18% incoming | Automatic |
| SILVER | 35,000 | 310 | 3.0/sec | +35% damage | -28% incoming | Automatic |
| GOLD | 75,000 | 450 | 4.5/sec | +55% damage | -40% incoming | Automatic |
| DIAMOND | 150,000 | 650 | 6.5/sec | +80% damage | -55% incoming | Automatic |
| SAINT | 300,000 | 1000 | 10.0/sec | +120% damage | -75% incoming | Automatic |

### Aura Modes (been expanded from 2 to 4)

| Mode | Effect | Pool Drain | Visual |
|------|--------|------------|--------|
| OFFENSE | +X% damage (rank-based) | 5 per hit dealt | Red particle aura around weapon |
| DEFENSE | -X% incoming damage | 10 per hit taken | Blue-white shield shimmer |
| BALANCE | Half of both bonuses | 3 per hit any | Purple mixed aura |
| RECOVERY | +50% pool regen, no other bonuses | None | Green mist around body |

Toggle via keybind (default: G). Mode shown in HUD.

### Aura Techniques (24 total — unlocked by rank)

Aura techniques are **not spells**. They cost aura pool, not mana. They can be used while holding any item, including weapons. This is what makes "pure aura" viable — you get ranged, mobility, and AoE options without any spell investment.

| Rank | Technique | Cost | Effect | Animation | Atom Affinity |
|------|-----------|------|--------|-----------|---------------|
| MORTAL | Aura Pulse | 10 | Push enemies back 3 blocks | Expanding ring from body | None |
| MORTAL | Aura Sense | 5 | Highlight living entities 20 blocks | Brief flash from eyes | MIND |
| IRON | Aura Step | 15 | Dash 5 blocks forward, leave afterimage | Fast horizontal movement | AIR |
| IRON | Aura Clap | 20 | Deal damage to enemies directly in front | Hands clap, shockwave | THUNDER |
| BRONZE | Aura Slam | 25 | Ground pound, 3-block AoE, knockback | Jump and slam down | EARTH |
| BRONZE | Aura Leap | 20 | Leap 8 blocks up/forward | Propel upward | AIR |
| SILVER | Aura Barrier | 30 | Absorb 60% damage for 3 seconds | Translucent shell forms around you | EARTH |
| SILVER | Aura Pull | 20 | Pull one enemy toward you | Tether hand motion | VOID |
| GOLD | Aura Projection | 40 | Hurl condensed aura blade (ranged, 15 blocks) | Sword made of light thrown forward | LIGHT |
| GOLD | Aura Speed | 25/sec | +50% movement speed while active | Speed lines behind player | AIR |
| DIAMOND | Aura Wings | 60 | 5-second flight + 50% speed | Ethereal wings from back | AIR+SPACE |
| DIAMOND | Aura Nova | 50 | 6-block AoE explosion centered on caster | Expanding sphere of light | LIGHT |
| DIAMOND | Aura Grasp | 30 | Hold an enemy in place for 3 seconds | Invisible hand holds target | SPACE |
| SAINT | Aura Storm | 10/sec | Continuous 8-block AoE, damage + slow around caster | Rotating aura field | ALL |
| SAINT | Aura Resurrection | ALL pool | Revive yourself once on death (5 min cooldown) | Phased golden form | LIFE+SPIRIT |
| SAINT | Aura Manifestation | 60/sec | Fully materialized aura entity fights beside you | Humanoid energy being | ALL |

### Aura Visual Manifestation

| Rank | Visual Addition | Intensity |
|------|----------------|-----------|
| MORTAL | Nothing | — |
| IRON | Faint shimmer on skin | Subtle |
| BRONZE | Minor particle trail behind movement | Faint |
| SILVER | Visible aura outline around body | Noticeable |
| GOLD | Aura colors match dominant atoms | Clear |
| DIAMOND | Faint wings/crown/beast shape via LayerRenderer | Strong |
| SAINT | Fully rendered ethereal wings + crown + ground beam | Dramatic |

Visuals scale with current aura pool: 100% pool = full manifestation, 0% pool = no manifestation.

### Aura + Cross-System Synergies

| System Pair | Synergy |
|-------------|---------|
| Aura + Magic | OFFENSE mode adds +X% to all spell damage. Casting spells builds strain. |
| Aura + Martial | Aura techniques can be chained BETWEEN combo hits. Aura Step → combo → Aura Slam → finisher |
| Aura + Pet | Aura rank is checked for pet taming. High rank = better pets. Pet attacks build strain. |
| Aura + Defense | DEFENSE mode + shield + healing spells = ultimate tank build |
| Aura + Race | Some races have innate aura bonuses (like Orc: +20% strain gain) |

---

## 5. MARTIAL ARTS SYSTEM

### Overview

Martial Arts is skill-based weapon combat. Build combo meter through precise attacks, spend it on finishers. Learn stances from masters found in the world. A pure martial artist rivals a mage in DPS through combos.

### Core Resources

**Stamina:**
- 100 base, regenerates at 10/second out of combat, 2/second in combat
- Each attack costs 5 stamina
- Block/dodge costs 10 stamina
- Stance abilities cost 15-30 stamina

**Combo Meter:**
- 0-100%, displayed on HUD
- Builds: +4% per successful hit, +8% for backstab, +12% for parry
- Decays: -2%/second, resets to 0 on taking damage
- Spent on: finishers (20-100% meter)

**Mastery:**
- 0-200% per weapon type (sword, axe, bow, staff, hammer, dagger, unarmed)
- Gains: +0.5% per kill, +1% per boss kill, +2% per finisher
- Milestones:
  - 25%: +5% attack speed
  - 50%: +10% crit chance
  - 75%: +15% damage
  - 100%: Unlock Martial Art Creator
  - 200%: Saintly Art passive (unique per weapon type)

### Stances (12 + 1 secret)

Learned from masters in the world. Each master has a test.

| Stance | Effect | Master | Location | Test |
|--------|--------|--------|----------|------|
| AGGRESSIVE | +25% damage, -20% defense, meter builds 2× faster | Master Rourke "The Onslaught" | Iron Concord Arena | Defeat 3 challengers in a row |
| DEFENSIVE | +30% armor, -10% damage, parry window 2× longer | Master Serena "Unmoving" | Sylvan Court Monastery | Survive 60 seconds taking <10 damage |
| BALANCED | +10% damage, +10% speed, neutral bonuses | Master Yuki "The Still Lake" | Mountain peak shrine | Defeat master in duel above 50% HP |
| EVASIVE | +20% dodge chance, backstab bonus +25% | Master Thorne "Shadowfoot" | Random village rooftop | Chase master through rooftops |
| BERSERKER | +40% damage below 50% HP, cannot block | Master Vorn "Bloodhowl" | Ash-Horn lava pits | Kill 10 enemies below 30% HP without healing |
| GUARDIAN | +20% to nearby allies, taunt on hit | Master Palwyn "The Bulwark" | Minecolonies Town Hall | Protect villager from 5 waves |
| ASSASSIN | +30% crit from behind, -30% max HP | Master Nyx "Silent Blade" | Cave under waterfall | Assassinate 3 targets unseen |
| DANCER | +15% speed, attacks reduce cooldowns by 0.5s | Master Elara "Whisperwind" | End floating islands | Rhythm challenge with sword strikes |
| IRON_BODY | Convert 20% damage taken into stamina | Master Gorim "The Mountain" | Under desert temple | Take 50 hits without blocking/dodging |
| FLOW | Each consecutive hit on same target +2% (stack 10×) | Master Rin "The River" | Beside waterfall | Hit dummy 50 times without missing |
| TEMPEST | +10% attack speed per kill (resets on death) | Master Kaelen "Stormchaser" | Lightning-struck tower | Defeat master during thunderstorm |
| SENTINEL | Cannot be knocked back, +10% armor per nearby ally | Master Theron "The Last Wall" | Abandoned End fortress | Defend NPC for 3 minutes against endless mobs |
| OMNI (secret) | Can switch between ANY stance instantly (30s CD) | Master Zero "The First" | Appears after all 12 stances learned by server | Final trial: defeat all 12 masters' ghosts |

### Move Pool (15 moves per stance)

Moves are organized into 3 categories:

**Basic Attacks (5):**
| Move | Damage× | Meter Build | Stamina Cost | Effect |
|------|---------|-------------|--------------|--------|
| Quick Slash | 0.8× | +2% | 3 | Fast, low damage |
| Heavy Slash | 1.4× | +4% | 6 | Slow, high damage |
| Thrust | 1.0× | +3% | 4 | Medium speed, pierces armor +10% |
| Sweep | 0.6× | +2% | 5 | Hits all enemies in arc, slows |
| Rising Strike | 1.2× | +5% | 7 | Launches enemy upward |

**Special Moves (5):**
| Move | Damage× | Meter Build | Stamina Cost | Effect |
|------|---------|-------------|--------------|--------|
| Parry | 0× | +6% | 10 | Block next attack, counter for 2× |
| Backstep | 0× | 0% | 8 | Quick backward dodge |
| Lunge | 1.0× | +4% | 10 | Dash forward+attack, 5 blocks |
| Spin Attack | 0.8× | +3% per hit | 12 | Full 360° hit, hits all around |
| Stance Ability | Varies | Varies | 15-30 | Unique per stance |

**Stance-Specific Abilities (5 — stance dependent):**
Each stance has 5 unique special moves. Example for AGGRESSIVE:
| Move | Damage× | Meter | Stamina | Effect |
|------|---------|-------|---------|--------|
| Savage Strike | 2.0× | +8% | 20 | Massive single hit |
| Blood Rush | 0× | 0% | 25 | Heal 20% HP, +50% damage 5s |
| Intimidate | 0× | +5% | 10 | Reduce enemy armor 20% 8s |
| Berserk Charge | 0.7×/hit | +3%/hit | 30 | Charge forward 10 blocks, hitting all |
| Execute | 3.0× | +15% | 25 | Only usable on enemies below 20% HP |

### Finishers (7)

Spend combo meter for powerful finishing moves:

| Finisher | Meter Cost | Effect | Damage× |
|----------|------------|--------|---------|
| CRESCENT | 30% | Wide arc, hits all enemies in front, knocks back | 2.0× |
| PIERCING WIND | 40% | Dash through target, applies bleed (5s, 1 HP/tick) | 2.5× |
| GROUND BREAKER | 50% | AoE around caster, knocks back all | 2.0× |
| RISING PHOENIX | 35% | Launches target upward, 50% more damage on landing | 1.8× (launch) + 1.5× (fall) |
| SHADOW CHAIN | 60% | Teleport behind target, guaranteed crit | 2.5× + guaranteed backstab |
| BLADE BARRIER | 45% | Deflect projectiles for 2 seconds, reflect 50% | 0× (defensive) |
| MORTAL STRIKE | 100% | 300% damage, 10-second personal cooldown. Screen flashes red. | 3.0×, +1% per 5% meter over 100 |

### Saintly Arts (200% Mastery)

When a weapon type reaches 200% mastery, unlock a permanent passive:

| Weapon | Saintly Art | Effect |
|--------|-------------|--------|
| Sword | Lasting Wound | Each hit applies a stacking 2% damage debuff on enemy (max 20%) |
| Axe | Sundering Blow | Ignore 30% armor on heavy attacks |
| Bow | Seeking Eye | Arrows have 50% homing toward nearest target |
| Staff | Arcane Conduit | Spells cast in melee range cost 25% less mana |
| Hammer | Unstoppable Force | Cannot be knocked back, heavy attacks stun for 1s |
| Dagger | Shadow Dance | Crits make you invisible for 2 seconds |
| Fist | Iron Fist | Unarmed attacks do as much damage as diamond sword |

### Martial Art Creator (Unlocked at 100% mastery in any weapon)

UI screen that lets you build custom combos:

1. Choose stance (if you know more than one)
2. Select 3-5 moves from the pool of 15
3. Select finisher from 7
4. Name your combo
5. Combo multiplier increases with mastery: ×1.05 at 100%, ×1.50 at 200%

Created combos can be bound to a key sequence (e.g., left click ×3 → right click → sneak).

---

## 6. RACE SYSTEM

### 20 Races

Each race has:
- Atom bonus (+0.10 to specific atoms)
- Atom caps (maximum per atom, or overall)
- Traits (passive abilities)
- Signature mechanic (active ability, cooldown-based)
- hasManaHeart (can they learn magic?)
- Starter spells (if hasManaHeart)
- NPC interaction modifier
- Rarity weight

| Race | Atom Bonus | Atom Caps | Traits | Signature Mechanic | Mana Heart | Weight |
|------|-----------|-----------|--------|-------------------|------------|--------|
| HUMAN | None | None | Versatile (+10% all XP) | Adaptability (respec one evolution choice per life) | ✅ Yes | 10 |
| ORC | +0.10 BODY | BODY max 0.90 | +20% strain gain, +1 HP/level | Battle Roar (+25% ally damage, 15s, 90s CD) | ❌ No (2% awakening) | 10 |
| ELF | +0.10 SPIRIT, +0.05 MIND | SPIRIT max 0.95 | +10% mana regen | Fey Step (teleport 8 blocks, 15s CD) | ✅ Yes | 6 |
| DWARF | +0.10 EARTH, +0.05 METAL | EARTH max 0.90, METAL max 0.90 | +20% armor effectiveness | Stoneform (+40% armor, 10s, 60s CD) | ✅ Yes | 10 |
| BEASTFOLK | +0.10 BODY, +0.05 WOOD | BODY max 0.85 | +10% movespeed, +5% jump | Wild Senses (highlight enemies 30 blocks through walls, 20s, 45s CD) | ❌ No (2% awakening) | 10 |
| MERFOLK | +0.10 WATER, +0.05 ICE | WATER max 0.95 | Infinite water breathing, +50% swim speed | Aqua Affinity (create water bubble, 30s, 120s CD) | ✅ Yes | 6 |
| UNDEAD | +0.10 DEATH, +0.05 SHADOW | DEATH max 0.90 | +20% poison resist, +10% dark vision | Death's Respite (survive killing blow once per day) | ✅ Yes | 3 |
| DRAGONBORN | +0.10 FIRE, +0.05 THUNDER | FIRE max 0.90, THUNDER max 0.85 | +10% fire damage, +1 armor | Breath Weapon (cone of fire/lightning, 20s CD, scales with FIRE+THUNDER fluency) | ✅ Yes | 3 |
| FAE | +0.10 LIGHT, +0.05 CHAOS | LIGHT max 0.80, CHAOS max 0.80 | +10% movespeed, -10% max HP | Glamour (invisibility 8s, 45s CD, breaks on attack) | ✅ Yes | 2 |
| GIANTKIN | +0.10 EARTH, +0.05 BODY | EARTH max 0.90, BODY max 0.95 | +2 HP/level, +15% knockback resist, -10% movespeed | Giant's Grip (dual-wield 2-handed weapons, 30s, 120s CD) | ❌ No (2% awakening) | 2 |
| VOIDBORN | +0.10 VOID, +0.05 SPACE | VOID max 0.95 | +10% void damage, night vision | Void Shift (teleport through shadows, 20 blocks, 20s CD) | ✅ Yes | 1 |
| AUTOMATON | +0.10 METAL, +0.05 ORDER | METAL max 0.95, ORDER max 0.85 | +3 armor, -20% mana pool, no food needed | Overcharge (+50% speed and damage, 10s, then shutdown 5s, 90s CD) | ❌ No (2% awakening) | 1 |
| SHADOW_TOUCHED | +0.10 SHADOW, +0.05 LIGHT | SHADOW max 0.90, LIGHT max 0.80 | +15% dark vision, -10% fire resist | Veil Walk (pass through walls, 3s, 90s CD) | ✅ Yes | 2 |
| ARACHNE | +0.10 POISON, +0.05 WOOD | POISON max 0.90 | +20% poison damage, climb walls | Web Snare (slow target 60% for 4s, 25s CD) | ✅ Yes | 2 |
| PHOENIXKIN | +0.10 RADIANT, +0.05 FIRE | RADIANT max 0.90, FIRE max 0.90 | +20% fire resist, reborn once per life with 50% HP | Rebirth (on death, revive with 50% HP, 1/life) | ✅ Yes | 1 |
| DEEP_ONE | +0.10 CRYSTAL, +0.05 WATER | CRYSTAL max 0.95 | +20% mining speed in dark, +10 swim speed | Crystal Burst (AoE blind + damage in dark, 30s CD) | ✅ Yes | 2 |
| STORM_BORN | +0.10 THUNDER, +0.05 AIR | THUNDER max 0.95, AIR max 0.85 | +10% speed in storms, no lightning damage | Storm Call (summon lightning strike, 45s CD, scales with THUNDER) | ✅ Yes | 1 |
| BLOOD_KIN | +0.10 BLOOD, +0.05 BODY | BLOOD max 0.95 | +15% lifesteal, -10% max HP | Blood Price (convert 20% HP to mana, 30s CD) | ✅ Yes | 3 |
| WILDER | +0.10 WOOD, +0.05 LIFE | WOOD max 0.90, LIFE max 0.90 | +10% nature damage, +10% food healing | Nature's Embrace (heal 20% HP + remove negative effects, 120s CD) | ✅ Yes | 6 |
| STONE_BORN | +0.10 CRYSTAL, +0.05 EARTH | CRYSTAL max 0.90, EARTH max 0.90 | +15% mining speed, +1 armor | Crystal Armor (+20% armor 15s, 90s CD) | ✅ Yes | 3 |

### Race Selection

On first login, 5 random races from a weighted pool are offered. The pool is biome-weighted (you're more likely to get races matching your spawn biome).

### Rarity Constraints

| Rarity | Example Races | Weight |
|--------|---------------|--------|
| Common (10) | Human, Orc, Dwarf, Beastfolk | Common pool |
| Uncommon (6) | Elf, Merfolk, Wilder | Uncommon pool |
| Rare (3) | Dragonborn, Undead, Blood Kin, Stone Born | Rare pool |
| Epic (2) | Fae, Giantkin, Deep One, Shadow Touched, Arachne | Epic pool |
| Mythic (1) | Voidborn, Automaton, Phoenixkin, Storm Born | Mythic pool |
| Legendary (0.5) | True Dragon | Full Moon only, special condition |
| Cosmic (0.1) | Star-Touched | Only after Cosmic Boss kill during Weave Fracture |

---

## 7. RARITY SYSTEM

### 7 Tiers

| Tier | Color | Approx Chance | Core Meaning |
|------|-------|---------------|-------------|
| COMMON | White (#FFFFFF) | ~50% | Vanilla equivalent, no new mechanics |
| UNCOMMON | Green (#55FF55) | ~25% | One minor twist, slightly different AI |
| RARE | Blue (#5555FF) | ~15% | One major new mechanic, atom-aligned |
| EPIC | Purple (#AA00AA) | ~7% | Two synergizing mechanics, server notification |
| MYTHIC | Gold (#FFAA00) | ~2.5% | Three mechanics, chunk permanently altered |
| LEGENDARY | Red (#FF5555) | ~0.1% | World-altering, unique name, permanent buffs |
| COSMIC | Magenta (#FF55FF) | ~0.01% | Server-halting, dimension tears, once-per-lifetime |

### Rarity Applied Across All Systems

**Monsters** — Stat multiplier: ×1 / 1.5 / 2.5 / 5 / 12 / 25 / 50

| Rarity | Visual | Death Effect | Special |
|--------|--------|-------------|---------|
| COMMON | Nothing | Nothing | — |
| UNCOMMON | Faint outline (glow effect) | Nothing | Drops 2× loot |
| RARE | Particle aura + chime sound | Nothing | Drops 3× loot, one guaranteed material |
| EPIC | Pulsing aura + nameplate + server ping | Colored ground spot (fades 1 day) | Drops 4× loot, guaranteed rare+ item |
| MYTHIC | Screen-edge gold glow + terrain deformation + server chord | Permanent Scar (attracts same-atom spawns) | Guaranteed Ego drop |
| LEGENDARY | Reality shimmer + nametag through walls + weather micro-change + bass rumble | Tombstone (clickable fight stats) | Grants permanent buff on kill, server broadcast |
| COSMIC | Dimensional tear + all audio cuts + 3s silence + single piano note | Rift (permanent chunk alteration, cosmic spawns, Shrine of Fallen) | Once-per-server-lifetime |

**Pets** — Taming requirements, evolution potential, bond cap all scale with rarity
**Spells** — Computed from atoms+form+behavior+evolution+drift. Cosmic = sentient.
**Ego Items** — 15% of rare+ drops. 8 personalities. Sovereign items get unique names.
**Bosses** — Procedural from biome atoms. Epic+ has phases, telegraphed attacks.
**Composites** — Discovery tiers require higher rarity conditions.

### Rarity Score Engine

When a monster/pet/boss is generated, a score determines rarity:

| Condition | Score Added |
|-----------|-------------|
| Moon phase (2 = +2, 6 = +1) | +1 to +2 |
| Chunk has matching biome atoms | +1 per atom matching |
| Player strain > 5000 | +1 |
| Chunk unvisited for 7+ days | +2 |
| Group of 3+ players nearby | +1 |
| Weave Fracture active | +5 |
| Night time | +1 |
| Difficulty (100+ days without death) | +1 per 50 days |

**Rarity Threshold:** Common: 0-1, Uncommon: 2-3, Rare: 4-6, Epic: 7-10, Mythic: 11-15, Legendary: 16-20, Cosmic: 21+

### Rarity Cascade (The Discovery Chain)

```
Rare pet → evolves Mythic → discovers atom deposit
                                         ↓
                         Forge Epic spell → spell drifts to Legendary
                                                  ↓
                                    Attracts Mythic boss → drops Legendary Ego
                                                                  ↓
                                                     Ego dreams point to Legendary dungeon
                                                                  ↓
                                                    Dungeon has Cosmic lore fragment
                                                                  ↓
                                               Fragment hints at Cosmic entity location
                                                                  ↓
                                           5 players band together → server fights Cosmic Boss
                                                                  ↓
                                                    Cosmic Relic → powers Weave Nexus
```

---

## 8. ENEMY SYSTEM

### 4 Enemy Categories

**Herbivore** (passive):
- Flee AI — runs when attacked
- Drops: LIFE/WOOD/EARTH essence, leather, food
- Rarity variants: larger herds, alpha colors

**Predator** (aggressive):
- Pack tactics — 2-6 predators work together
- Flanking behavior — some draw aggro while others circle
- Drops: BLOOD/BODY essence, bones, teeth, furs
- Rarity variants: pack leader = Rare+, +50% to all stats

**Elemental** (magic immune at high atom):
- 80% composed of a single atom
- Immune to spells of that atom type at 80%+ purity
- Drops: atom essences, aura crystals
- Rarity variants: dual-element at Epic+, triple at Mythic+

**Rarity-Scaled** (rare spawns of any type):
- Stat multiplier per tier
- Visual escalation
- Death effects

### Enemy Memory System

Per-chunk data tracks:
- `hasFledFromPlayer:<UUID>` — boolean
- `timesDamagedByPlayer:<UUID>` — integer

When an enemy's `timesDamagedByPlayer` reaches 50+ hits, a **Nemesis** variant spawns:
- 1.5× size of normal
- 2× damage output
- Targets the specific player that hit it most
- Has a unique name in red
- Drops: guaranteed rare+ item

### Environmental Enemy AI

| Atom | AI Behavior |
|------|-------------|
| FIRE | Ignites grass/wood beneath feet, leaves fire trail |
| WATER | Retreats to water to heal (+10 HP/sec in water) |
| EARTH | Burrows underground, ambushes when player passes |
| AIR | Dodges 30% of ranged attacks, moves 20% faster |
| SHADOW | Invisible in darkness, attacks from behind |
| LIGHT | Blinds player on hit (2s blindness) |
| ICE | Slows on hit, creates ice patches on ground |
| THUNDER | Speed boost, chain lightning on hit |

### Boss System

**Procedural Generation:**
1. Select chunk
2. Read biome atoms → pick 1-3 atoms for composite boss
3. Generate unique name from atom phonetics
4. Assign 2-4 abilities from pool of 20 (atom-dependent)
5. Spawn arena structure (NBT file placement)

**Boss Categories:**
| Type | Announcement | Loot | Failure Penalty |
|------|-------------|------|-----------------|
| World | 1 hour ahead, server-wide | Server-wide loot table | Becomes Enraged (+50% damage), destroys nearby colony structure |
| Dungeon | None (personal) | Personal loot | Resets gauntlet progress |
| Faction | Faction-wide | Shifts faction power -20 | Faction loses reputation |
| Echo | None | Unique loot from dead player's build | Nothing (echo despawns) |

**Boss Mechanics (Epic+):**
- 2+ phases (at 75% HP, 50% HP, 25% HP)
- Telegraphed attacks (2-second windup with particle indicator)
- Party scaling: HP × (1 + 0.3 × (players-1))
- Guaranteed loot drop matching boss rarity

**Boss Ability Pool (20 abilities):**
| # | Ability | Atom | Effect |
|---|---------|------|--------|
| 1 | Flame Breath | FIRE | Cone of fire, ignites ground |
| 2 | Frost Nova | ICE | AOE freeze + damage |
| 3 | Chain Lightning | THUNDER | Jumps to 5 targets |
| 4 | Earth Spike | EARTH | Spikes from ground, knockback |
| 5 | Whirlwind | AIR | Pulls nearby, constant damage |
| 6 | Shadow Step | SHADOW | Teleports behind furthest player |
| 7 | Light Burst | LIGHT | AOE blind + damage |
| 8 | Life Drain | LIFE | Steals HP from all players |
| 9 | Death Mark | DEATH | DoT that increases with player's missing HP |
| 10 | Meteor | FIRE+EARTH | Large AoE delayed impact |
| 11 | Tsunami | WATER | Pushes all players back 20 blocks |
| 12 | Crystal Prison | CRYSTAL | Traps random player in crystal (must be broken by others) |
| 13 | Void Zone | VOID | Zone of constant damage + slow |
| 14 | Time Warp | TIME | Slows all players 50% for 3s |
| 15 | Space Fold | SPACE | Teleports all players randomly |
| 16 | Chaos Orb | CHAOS | Bouncing orb that applies random debuff |
| 17 | Iron Wall | METAL | Boss gains 80% damage reduction for 5s |
| 18 | Poison Spores | POISON | Spores spread, AoE poison |
| 19 | Spirit Wail | SPIRIT | Reduces all healing by 50% for 8s |
| 20 | Blood Pact | BLOOD | Boss sacrifices 20% HP to deal equal damage split among players |

---

## 9. PET SYSTEM

### Overview

Pets are persistent creatures that follow, fight, and evolve with you. They have their own atom affinities, bond level, and evolution branches.

### Pet Data Capability

Per-pet stored data:
```java
UUID owner;           // Who tamed it
String species;       // "Ashfang", "Merhorse", "Dragon", etc.
Map<Atom, Float> atoms; // Pet's atom affinities (drives evolution)
int evoPoints;        // Total experience
int bond;             // 0-1000, increases with interaction
String evolutionBranch; // Which fork chosen at each evo milestone
```

### Deterministic Taming (4 Conditions)

100% success if ALL 4 conditions are met:

| Condition | Check |
|-----------|-------|
| Aura rank ≥ pet tier | Rare pet needs at least Silver aura, etc. |
| Shared atom affinity | You and pet must share at least 2 atoms at >30% |
| Calming action | Use specific item (varies by species) within 5 blocks |
| Proximity | Stand within 5 blocks for 5 continuous minutes |

**Failure:** 1 condition not met = creature flees. 2-day real-time cooldown before it reappears in the chunk.

### Pet Species

| Species | Tier | Primary Atoms | Mount? | Base |
|---------|------|---------------|--------|------|
| Ashfang (fire hound) | Common | FIRE > 60% | Ground (at 200 bond) | Wolf model |
| Merhorse | Uncommon | WATER > 60% | Aquatic (at 200 bond) | Horse model |
| Young Dragon | Rare | FIRE+THUNDER > 50% | Flying (at 600 bond + Silver aura) | Dragon model (GeckoLib) |
| Frost Bear | Uncommon | ICE+EARTH > 50% | Ground (at 200 bond) | Bear model |
| Crystal Wisp | Rare | CRYSTAL+LIGHT > 60% | None (floating) | Particle entity |
| Shadow Panther | Rare | SHADOW+BLOOD > 50% | Ground (at 200 bond) | Panther model |
| Void Serpent | Epic | VOID+SPACE > 60% | Flying (at 600 bond) | Serpent model |
| Thunder Roc | Epic | THUNDER+AIR > 60% | Flying (at 600 bond) | Bird model |
| Phoenix | Mythic | RADIANT+FIRE+LIFE > 50% | Flying (at 600 bond + Gold aura) | Bird model + particles |
| Legendary Best Friend | Legendary | Any 3 atoms > 60% | All terrain | Player's preferred form |
| Cosmic Entity | Cosmic | ALL atoms > 40% | Reality (teleports) | Abstract light form |

### Bond System

Bond increases by +1 per minute when:
- Pet is within 10 blocks
- Pet is fed its favorite food (varies by species: +5)
- Pet successfully attacks an enemy (+2)
- Pet levels up (+10)

**Bond Gates (unlock at bond thresholds):**
| Bond | Unlock |
|------|--------|
| 200 | Mount (rideable) |
| 500 | Cast spells while riding |
| 800 | Pet attacks independently (AI mode: aggressive/defensive/passive toggle) |
| 1000 | Bonded Soul (pet can sense your health through walls, teleports to you if >50 blocks away) |

### Pet Evolution

At evoPoints 100, 300, and 900, the pet can evolve. Each evolution has 3 choices:

| Milestone | Option A | Option B | Option C |
|-----------|----------|----------|----------|
| 100 evo | Size Up (+20% damage, +10% HP) | Speed Up (+20% attack speed, +15% movespeed) | Element Shift (gain second dominant atom at 40%) |
| 300 evo | Armored (+30% defense) | Feral (+40% damage, -20% defense) | Support (heals you for 20% of its damage) |
| 900 evo | Legendary Form (unique visual, +50% all stats) | Split Bond (create a second baby pet with 50% stats) | Soul Merge (pet becomes a permanent aura around you, +15% all damage) |

### Pet Death

**On death:**
- Pet drops a **Memorial Tag** (item, player-named)
- Bond resets to 0 if not resurrected within 24 hours
- If bond was >500, pet appears as a ghost at its death location (visual only)

**Shrine of Memory interaction:**
| Option | Cost | Effect |
|--------|------|--------|
| Resurrect | 500 SLP | Pet returns at 50% HP, bond restored to half |
| Absorb | Free | Permanently gain +5% of pet's dominant atom fluency |
| Bury | 100 SLP | Pet is memorialized. Permanent +5% global damage buff named after the pet |

---

## 10. NPC COMPANION SYSTEM

### Overview

NPC companions are persistent AI allies that learn, grow, and can permanently die. They have personalities, talent ranks, and can learn magic.

### Recruitment

NPCs spawn in:
- Villages (faction capitals, Minecolonies settlements)
- Camps (random worldgen, bandit/merchant/scholar)
- Dungeons (boss chambers, treasure rooms)

**Recruitment:**
1. NPC has a **Destiny Quest** (e.g., "Help me find my lost brother" / "Escort me to the Spire")
2. Complete the quest
3. NPC asks to join you
4. You can accept or decline
5. If you decline, NPC stays at that location indefinitely

### Talent Ranks

| Rank | How to Reach | Bonus |
|------|-------------|-------|
| COMMON | Base state | Standard AI |
| EXCEPTIONAL | Survive 10 days | +20% damage, +1 spell slot |
| HEROIC | 50 kills OR 100 spells cast → choose Class | +40% damage, class ability |
| MYTHIC | Survive a boss fight without dying | +60% damage, permanent stat buff |
| LEGENDARY | Complete Destiny Quest (if they had one) | Free resurrection on death |

**Classes (unlocked at HEROIC):**
| Class | Effect |
|-------|--------|
| Vanguard | +30% HP, taunt ability, heavy attacks |
| Blaster | +40% spell damage, ranged attacks |
| Warden | Can command your pet, support heals |
| Skirmisher | +30% movespeed, bleed attacks, dart in/out AI |

### Magic Learning

NPCs slowly absorb atom fluency from their environment:
- +0.001/hour of the chunk's dominant atom
- When any two atoms reach 60% → auto-discovers composite
- **Tome Teaching:** You craft a duplicate spell tome (costs 500 Insight + 72h study) → NPC studies for 3 real days → permanently learns that spell

### Personality Matrix

3 axes, each with a slider (0-100):

| Axis | 0 | 100 | Effect |
|------|---|-----|--------|
| Altruism vs Pragmatism | Shares loot generously | Keeps best loot for self | Affects equipment sharing |
| Curiosity vs Cautiousness | Explores dangerous biomes | Stays in safe areas | Affects exploration AI |
| Loyalty vs Ambition | Stays with you forever | May leave for stronger faction | May betray you at low loyalty |

Personality is randomly generated on NPC spawn. It can shift based on events (e.g., you let them die → -20 loyalty).

### NPC Permadeath

When NPC dies:
1. Drops a **Tattered Soulbound Tome** (unique item)
2. At Shrine of Memory:

| Option | Cost | Effect |
|--------|------|--------|
| Resurrect | 500 SLP + original Destiny Quest (if any) | NPC returns at Common rank, loses all progress |
| Absorb | 200 SLP | Permanently gain 10% of NPC's atom fluency |
| Enshrine | 100 SLP | NPC becomes permanent ghost in your colony. Colony happiness +10 permanently |

### Offline Simulation

Every real-world hour, for each unloaded NPC:
1. Roll encounter type (weighted):
   - Combat: 40% chance → deduct HP, add Strain+Evo
   - Discovery: 30% chance → +0.01 to random atom
   - Rest: 30% chance → recover HP, +0.5% to all atoms
2. If combat HP reaches 0 → NPC is at death's door (log in within 24h or they die)
3. Log shown when chunk loads: *"Your companion Kaelen found a strange crystal formation (+0.02 CRYSTAL)"*

**Performance cap:** Max 10 NPCs per player simulated per hour. If >10, only the highest-bond ones simulate.

---

## 11. FACTION SYSTEM

### 6 Major Factions

| Faction | Biome | Capital | Bonus (Exalted) | Reputation Gain |
|---------|-------|---------|-----------------|-----------------|
| Iron Concord | Mountains | Ironforge | +20% armor craft, +15% weapon damage | Mining, smithing, arena battles |
| Sylvan Court | Forests | Silverwood | +20% taming speed, +10% nature spells | Taming, herb gathering, trading |
| Karak-Thal | Caves | Deep Crystal | +20% crystal affinity, +10% mining speed | Mining, crystal trading, deep exploration |
| Sunken Throne | Oceans | Abyssal Keep | +20% aquatic affinity, +20% swim speed | Fishing, ocean exploration, pearl trading |
| Ash-Horn Alliance | Volcanoes | Ash Bastion | +20% fire damage, +10% lava immunity | Battle, raids, tribute offerings |
| Spire of Whispers | End/Highlands | Floating Spire | +20% spell cooldown reduction, +10% insight gain | Lore discovery, tome trading, magic use |

### Reputation Tiers

| Tier | Reputation Needed | Benefits |
|------|------------------|----------|
| Stranger | 0 | Only basic trades, no discounts |
| Known | 100 | 5% discount on basic items |
| Friendly | 500 | 10% discount, access to mid-tier items |
| Honoured | 2000 | 20% discount, access to rare items (including spell tomes) |
| Exalted | 10000 | 30% discount, access to all items, faction cape, faction buff permanent |

### Procedural Minor Factions

Generated per world seed (5-15 minor factions):

```java
record MinorFaction(
    String name,           // "The Amber Covenant"
    String goal,           // "seeks ancient knowledge"
    String leaderName,     // "Elder Mira"
    String leaderTitle,    // "Keeper of Tomes"
    int power,             // 0-100, drifts
    Biome homeBiome,
    BlockPos campLocation
);
```

**Power drift:**
- Player kills a faction member: -5 power
- Player completes a faction quest: +2 power  
- Faction reaches 0 power → faction disbands (camp becomes ruins)
- Faction reaches 100 power → faction founds a city (new Minecolonies settlement)

---

## 12. WORLD SYSTEMS

### Moon Phase System (MoonPhaseData)

8-phase cycle, advancing 1 phase per in-game hour (full cycle = 8 hours real time):

| Phase | Magic Damage Bonus | Spawn Bias |
|-------|-------------------|------------|
| New | 0% | SHADOW, VOID |
| Waxing Crescent | +10% | AIR, SPACE |
| First Quarter | +20% | WATER, ICE |
| Waxing Gibbous | +35% | FIRE, THUNDER |
| Full | +50% | ALL (LIGHT +50%) |
| Waning Gibbous | +35% | EARTH, CRYSTAL |
| Last Quarter | +20% | WOOD, METAL |
| Waning Crescent | +10% | LIFE, SPIRIT |

**Display:** Moon phase shown in Grimoire UI preview, spell forge, and HUD.

### Weather System (6 types)

Weather triggers when chunk's dominant atom crosses specific thresholds:

| Weather | Trigger Condition | Effect | Duration |
|---------|------------------|--------|----------|
| EMPERSTORM | FIRE > 70% in chunk | Fire spells cost -30% mana, water spells +50% mana | 20-40 min |
| GLACIAL BLIZZARD | ICE > 70% | -20% player speed, +50% ice damage, snowfall | 20-40 min |
| THUNDER-RIFT | THUNDER > 60% + AIR > 50% | Lightning strikes grant +10 mana per hit, chain lightning on crit | 15-30 min |
| VOID-ECLIPSE | VOID > 60% + SHADOW > 50% | -1 HP/2s HP drain, +70% void damage, dim light | 10-20 min |
| BLOOM-SHOWER | LIFE+SPIRIT > 60% | Healing doubled, undead take DoT, golden sparkles | 20-30 min |
| CRYSTAL-SING | CRYSTAL+EARTH > 60% | +50% mining speed, crystal spawn rates doubled | 20-40 min |

**Weather Vane block** (Minecolonies building): Predicts next day's weather at 80% accuracy. Right-click to read.

### Biome Atom Tagging

JSON configuration per biome:
```json
{
  "biome": "minecraft:desert",
  "atoms": {
    "FIRE": 0.40,
    "EARTH": 0.30,
    "AIR": 0.15
  }
}
```

**Effects of matching biome:**
- Standing 10 minutes in a biome: +0.001 to tagged atoms
- Spells in matching biome: 20% less mana cost
- Bosses generated in biome: use biome's atom composition
- NPCs in biome: gain passive atom XP toward biome atoms
- Pet evolution: biased toward biome atoms

### Atom Well Block

Placeable block that slowly absorbs atom concentration from the chunk:
- Crafted from: 4 stone + 1 crystal shard + 1 essence (of the atom type)
- Right-click to see current concentration
- Slowly changes chunk atom concentration toward its own atom type
- Can be used by multiple magic circles (Circle 4+)
- Redstone output: emits signal strength proportional to concentration

### Weave Fracture (Global Event)

Every 30 real-days (configurable):
1. Server-wide announcement: *"The Weave trembles. All atoms spike."*
2. For 1 hour, ALL player atom fluencies are +0.10
3. Massive storms in every biome simultaneously
4. Rare composite bosses spawn with higher frequency
5. Cosmic spawn conditions are met for the duration
6. At the end, a permanent Weave Scar remains in the chunk where the most players gathered

---

## 13. ENDGAME SYSTEMS

### SLP (Soul Legacy Points)

Account-bound currency. Survives reincarnation.

| Action | SLP Gained |
|--------|-----------|
| Level up | +5 |
| Discover a new spell | +20 |
| Evolve a spell | +50 |
| Tame a pet | +10 |
| Kill a boss | +100 |
| Build a block (in colony) | +5 (capped at 500/colony) |
| Complete a faction quest | +25 |
| Find a master | +50 |
| Achieve 200% weapon mastery | +200 |

### Reincarnation

**Cost:** 1000 SLP

**What happens:**
1. Your character dies (permanently — this is an active choice, not death)
2. You choose a new race (biome-weighted random pool, or 500 SLP to pick any)
3. Keep:
   - 10% of SLP as Legacy Potential (+1% global bonus per 100 legacy)
   - 1 Ego item (choose wisely)
   - All insight spent on permanent upgrades
4. Lose:
   - All atom fluency (reset to race base)
   - All spells (except Ego item)
   - All aura progress (strain, rank)
   - All martial arts mastery
   - All evolution choices
5. Old character becomes an **Ancestor NPC** wandering the world:
   - Uses your previous skin, name, and rough build
   - Sells the old gear you were carrying (at a discount)
   - Gives quests related to your old life
6. A tombstone marks your death location:
   - Clickable: shows "Life Story" (stats, bosses killed, spells discovered, distance walked)
   - Can be visited by other players

### Ascension

**Requirements:** Level 50 + ALL 3 Pillars at 100 OR kill 10 unique bosses

**Rewards:**
1. Ghost version of your build spawns as a world boss (challenge for other players)
2. Cosmetic halo on all future characters
3. Your name goes into the Hall of Heroes
4. +500 SLP permanent bonus (each time you ascend, +500, stacks)

### Pillar System

| Pillar | XP Gain | Soft Cap (75) | Prestige Perk (100) |
|--------|---------|---------------|---------------------|
| MIND | Casting spells (+2/cast) | XP gain drops to 10% | +10% max mana |
| BODY | Combat actions (+1/hit, +5/kill) | XP gain drops to 10% | -5% damage taken |
| SOUL | Minigame completion (+10/success, -5/failure) | XP gain drops to 10% | +10% SLP gain |

### Dynamic Difficulty

Every 100 real-time days without player death:
- +5% spawn rate per 10 days
- Cap at +200% (after 400 days)
- Affects: spawn frequency, mob damage +1% per 10 days, mob HP +1% per 10 days
- Resets on player death

### Hall of Heroes

Server-wide data tracking:
- All Legendary+ events (timestamp, players involved, outcome)
- Boss kills (who, what boss, damage dealt, date)
- Player achievements (first to Circle 7, first to Reincarnate, first to kill Cosmic boss)
- Ascended players (names, ascension count)
- Accessible from Weave Nexus or any Atom Well at Circle 5+

### Cosmic Spell Sentience

When a Cosmic rarity spell reaches 5000 usageXP, the spell becomes sentient:

1. Chat message: *"... I have been with you for so long. May I speak?"*
2. **Choice A: "Be free"** — The spell becomes a world entity that wanders, helping random players
   - You lose the spell permanently
   - +500 SLP
   - A world event triggers: the spell manifests as a unique creature
3. **Choice B: "Bind"** — The spell is permanently bound to you
   - +100% damage and effects
   - Cannot be removed from your grimoir
   - The spell can refuse to cast if it disagrees with your actions (low alignment)
   - Unique dialogue flavor text on cast

---

## 14. ITEM & EQUIPMENT SYSTEM

### Item Types

| Category | Count | Registry |
|----------|-------|----------|
| Elemental Materials | 6 | FIRE_ESSENCE, ICE_SHARD, DEATH_ASH, LIFE_BLOOM, KNOWLEDGE_FRAGMENT, LIGHT_CRYSTAL |
| Consumables | 3 | EMBER_FRUIT (FIRE), FROST_BERRY (ICE), SHADE_MUSHROOM (SHADOW) |
| Weapons (elemental) | 10 | FireSword, IceSword, LightningSword, DeathSword, LifeSword, KnowledgeSword, LightSword, LightningAxe, FirePickaxe, IceShovel |
| Special Weapons | 6 | LightningHammer, FireBow, IceStaff, DeathStaff, LifeStaff, LightStaff |
| Armor Sets (6 elements × 4 pieces) | 24 | Fire/Ice/Death/Life/Knowledge/Light sets |
| Magic Mediums | 7 | Grimoire, Wand, Orb, Tome, Crystal, Bloodstone, Spell Tome |

### Elemental Armor Stats

| Set | Enchantability | Toughness | Knockback Resist | Special Effect (2 pieces) | Special Effect (4 pieces) |
|-----|---------------|-----------|-----------------|--------------------------|--------------------------|
| FIRE | 15 | 1.0 | 0.0 | +10% fire damage, fire resist 1 | Melee attacks ignite enemies |
| ICE | 12 | 0.5 | 0.0 | +15% frost resistance | Melee attackers get slowed |
| DEATH | 18 | 2.0 | 0.1 | +15% wither resistance | +10% lifesteal |
| LIFE | 14 | 0.5 | 0.0 | +2 HP regen/min | +20% healing received |
| KNOWLEDGE | 20 | 1.5 | 0.05 | +10% mana regen | +10% spell damage |
| LIGHT | 25 | 1.0 | 0.0 | +15% radiant damage, blindness immunity | 10% chance to blind attacker |

### Ego Items

**Generation:** 15% of Rare+ drops become Ego items.

**8 Personalities:**
| Personality | L1 Ability | L3 Quest | L3 Upgrade |
|-------------|-----------|----------|------------|
| BRAVE | Last Stand: +50% damage below 15% HP | Survive 5 near-death experiences | Also heal 20% HP on proc |
| CUNNING | Ambush: +30% damage from behind | Backstab 50 enemies | Ambush also slows 40% |
| VENGEFUL | Retribution: 20% of damage reflected | Die 10 times while equipped | Reflected damage also heals |
| MERCIFUL | Mercy: Heals you for 10% of damage dealt | Heal 1000 HP total | Also cleanses one negative effect |
| ARCANE | Arcane Surge: +20% mana regen | Cast 500 spells | +25% spell damage for 5s after casting |
| ANCIENT | Ancient Knowledge: +10% insight gain | Discover 5 composites | Insight gain +25% |
| CURSED | Cursed Strikes: 10% chance to weaken enemy | Curse 100 enemies | Cursed enemies also take +15% damage |
| CHAOTIC | Wild Magic: 5% chance for double effect | Trigger 20 wild magic procs | Wild magic chance +5% |

**Ego Leveling:**
| Level | Requirement | Effect |
|-------|------------|--------|
| Dormant | Base | Standard weapon stats |
| Aware | 50 kills | +10% damage, Ego name appears |
| Willful | 200 kills | +20% damage, memory slot (stores one player name), L3 quest giver |
| Sovereign | 1000 kills | +30% damage, unique given name from atom phonetics, full personality unlock |

### Procedural Name Generation

4-layer system:
```
[Atom Prefix] + [Species Base] + [Title/Suffix] + [Rarity Epithet]
```

| Rarity | Pattern | Example |
|--------|---------|---------|
| COMMON | [Prefix]+[Species] | "Ember Wolf" |
| UNCOMMON | [Prefix]+[Breed] | "Frost Rimehowl" |
| RARE | [Prefix]+[Breed]+"the"+[Title] | "Abyssal Null Elemental the Chaining" |
| EPIC | [Ominous Prefix]+[Breed]+"the"+[Title] | "Ashen Bonewraith the Proliferating" |
| MYTHIC | [Prefix]+[Breed]+"the"+[Title]+"of"+[Location] | "Deepfreeze Prism Wraith the Fracturing of the Shattered Spire" |
| LEGENDARY | [Given Name]+"the"+[Breed]+", "+[Epithet] | "Nyarlathu the Star-Eater, the Silence Between Stars" |
| COSMIC | [Ancient Name]+", "+[Cosmic Epithet]+" — "+[Date] | "Aet-hiriya, the Silence That Thinks — the 14th of Snowfall" |

**Data-driven JSON:** All name tables loaded from `data/weave/naming/`. Data-pack overridable.
**Deterministic:** Same seed + same atoms = same name.
**Cosmic uniqueness:** Tracked in WorldSavedData, never repeats.

### Armor Set Bonus System

**Detection:** Items check NBT for element tag (`weave:element`).
**Singleton handler** (ArmorSetBonusHandler) ticks once per second:
1. Get player's equipped armor
2. Count pieces matching each element
3. Apply passive bonuses at 2-piece threshold
4. Apply active bonuses at 4-piece threshold
5. Each element has distinct bonuses (not just fluency gain)

---

## 15. PROGRESSION WEB

### Complete Dependency Graph

```
ATOMS (foundation)
├── Player Fluency ← Biomes, Combat, Items
├── Chunk Atoms ← Weather, Spell Casting, Death Effects
│
├── MAGIC SYSTEM
│   ├── Spell Building ← Atom Slots, Forms, Behaviors
│   ├── Spell Casting ← Mana, Circle Level
│   ├── Spell Evolution ← Usage XP, Evolution Choices
│   ├── Spell Drift ← Biome Matching
│   ├── Tome Discovery ← World Loot, Insight, Study Time
│   └── Composite Discovery ← Atom Ratios, Biomes, Moon, Fractures
│
├── AURA SYSTEM
│   ├── Strain ← Combat, Spell Casting
│   ├── Aura Pool ← Regen, Mode Usage
│   ├── Rank-Up ← Strain Threshold + Full Pool
│   ├── Aura Techniques ← Rank Level (12 techniques)
│   └── Visual Manifestation ← Rank Level
│
├── MARTIAL ARTS SYSTEM
│   ├── Weapon Mastery ← Kills, Finishers
│   ├── Stances ← Find Masters, Pass Tests
│   ├── Move Combo ← 15 Moves, 7 Finishers
│   ├── Combo Meter ← Combat Accuracy
│   ├── Saintly Arts ← 200% Mastery
│   └── Martial Art Creator ← 100% Mastery
│
├── RACE SYSTEM
│   ├── Selection ← First Login (5 random)
│   ├── Starter Spells ← Race Data
│   ├── Signature Mechanics ← Active Cooldown Abilities
│   └── Atom Caps ← Enforced Fluency Maximums
│
├── ENEMY SYSTEM
│   ├── Categories ← Herbivore, Predator, Elemental, Rarity
│   ├── Nemesis ← 50+ Hits by Same Player
│   ├── Rarity ← Score Engine (Moon, Strain, Group Size)
│   ├── Boss Generation ← Chunk Atoms + Rarity
│   └── Death Effects ← Rarity Tier (Scar, Tombstone, Rift)
│
├── PET SYSTEM
│   ├── Taming ← Aura Rank + Atom Affinity + Proximity
│   ├── Bond ← Interaction Time
│   ├── Evolution ← Evo Points (100/300/900)
│   ├── Mount ← Bond 200 (Ground), Bond 600 + Rank (Flying)
│   └── Death ← Memorial Tag, Shrine of Memory
│
├── NPC COMPANION SYSTEM
│   ├── Recruitment ← Destiny Quests
│   ├── Talent Ranks ← Survival, Combat, Magic
│   ├── Magic Learning ← Atom Absorption, Tome Teaching
│   ├── Personality ← 3 Axes (Altruism, Curiosity, Loyalty)
│   ├── Permadeath ← Tattered Soulbound Tome
│   └── Offline Simulation ← Hourly Encounters
│
├── FACTION SYSTEM
│   ├── 6 Major Factions ← Biome-Locked Capitals
│   ├── Reputation ← Quests, Trades, Kills
│   ├── Minor Factions ← Procedural, Power Drift
│   └── Minecolonies ← Village Tiers, Happiness
│
├── WORLD SYSTEMS
│   ├── Moon Phases ← 8-Phase Cycle, Damage Bonus
│   ├── Weather ← Chunk Atom Thresholds
│   ├── Biome Atom Tags ← JSON Config
│   ├── Atom Wells ← Player-Placed Concentration
│   ├── Weave Fractures ← 30-Day Global Event
│   └── Dynamic Difficulty ← 100-Day Survival
│
├── ENDGAME SYSTEMS
│   ├── SLP ← Account Currency
│   ├── Reincarnation ← 1000 SLP, New Race
│   ├── Ascension ← Level 50 + Pillars 100
│   ├── Pillars ← Mind/Body/Soul XP
│   ├── Hall of Heroes ← Server Achievements
│   └── Cosmic Sentience ← 5000 Spell XP
│
└── ITEM SYSTEMS
    ├── Armor Sets ← 6 Elements × 4 Pieces
    ├── Ego Items ← 8 Personalities
    ├── Procedural Names ← Data-Driven
    └── Rarity ← 7 Tiers Across All Systems
```

### Player Lifecycle

```
HOUR 1: Spawn → Choose Race → Learn starter spell → Cast first fireball
HOUR 2: Kill first enemy → Gain strain → Awaken aura (if lucky)
HOUR 5: Find first spell tome → Unlock new behavior
HOUR 10: Reach Circle 2 → Build first 2-atom spell → Discover first composite
HOUR 20: Find first Martial Master → Learn first stance
HOUR 50: Evolve first spell → Tame first pet
HOUR 100: Reach Circle 4 → Find faction → Join Iron Concord
HOUR 200: First Epic monster kill → Get first Ego item
HOUR 500: Reach Circle 7 → Find rare tome (TELEPORT)
HOUR 1000: First Mythic boss → Create permanent world scar
HOUR 2000: Reincarnate for first time → Begin legacy
HOUR 5000: First Legendary boss → Server-wide broadcast
HOUR 10000: Cosmic entity appears → Server unites → Epic battle
```

---

## 16. EXTERNAL MOD DEPENDENCIES

### Required

| Mod | Version | Integration | Must-Have Features |
|-----|---------|-------------|-------------------|
| **Minecraft Forge** | 1.20.1 | Core mod loader | Capabilities, events, registries (✅ Existing) |
| **GeckoLib** | 4.4+ | Animated entity models | Pets (Ashfang, Dragon, Merhorse), Bosses (5 types), Aura manifestation wings |

### Optional (Progressive Enhancement)

| Mod | Integration | Features Lost If Missing |
|-----|-------------|-------------------------|
| **Minecolonies** | Village building system, colony tiers, NPC citizens | Colony tiers, happiness system, citizen XP, colony-based quests |
| **Create Mod** | Train stations, cargo logistics, combat trains | Train travel, automated supply, rail combat |
| **Epic Fight** | Animation system for martial arts, combo system | Stance animations, combo finisher animations, martial art visual style |
| **Terralith** | Biome variety, atom tag diversity | Fewer biome types = less atom diversity |
| **BYG (Oh The Biomes You'll Go)** | More biomes for atom tagging | Same as above |
| **Deeper Dark** | Deep dark biome, new enemy types | Missing biome content |

### Compatibility Design

- All Weave features work **without** any optional mod
- Optional mods add **new content** (biomes, animation, buildings)
- If an optional mod is missing, the feature degrades gracefully
- Example: Without Epic Fight, martial arts uses vanilla swing animation but still does correct damage

### Configurable Dependencies (`weave-common.toml`)

```toml
[integrations]
    enableMinecolonies = true
    enableCreate = true
    enableEpicFight = true
    enableTerralith = true
    enableBYG = true
    enableDeeperDark = true
```

Each toggle is checked at startup. If the mod isn't installed and the config says true, a warning is logged but the mod still loads.

---

## 17. FULL IMPLEMENTATION PLAN

### Estimated Total: 9-15 months (1 developer full-time)

### Phase 0: Core Fixes (Weeks 1-2) — Make Existing Code Work

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Fix `sealOpposingAtoms()` — store sealed Set, clamp in setFluency | PlayerAtomData.java | 1 day | — |
| Implement atom Attraction/Repel tick handler | PlayerAtomData.java + AtomTickHandler.java | 1 day | — |
| Implement mana consumption in casting | SpellCaster.java, ManaData.java | 1 day | — |
| Implement aura rank-up logic (strain + pool check) | PlayerAuraData.java | 1 day | — |
| Implement aura mode damage/reduction in combat | ModEvents.java, LivingHurtEvent | 1 day | — |
| Fix ArmorSetBonusHandler — singleton, NBT matching | ArmorSetBonusHandler.java | 2 days | — |
| Grant race starter spell on selection | RaceSelectC2SPacket handler | 1 day | — |
| Enforce race atom caps in setFluency | PlayerAtomData.java | 1 day | — |
| Wire Grimoire Insight purchases | GrimoireData.java, InsightSpendScreen.java | 2 days | — |

### Phase 1: Magic System (Weeks 3-6)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Expand SpellForm enum to 30 forms | SpellForm.java | 1 day | — |
| Expand SpellBehavior enum to 22 behaviors | SpellBehavior.java | 1 day | — |
| Implement all 16 composite bonus effects | SpellEffectApplicator.java | 5 days | Phase 0 atom system |
| Implement atom→effect auto-tagging on hit | SpellEffectApplicator.java | 2 days | Phase 0 |
| Implement 6 new spell form entities (BEAM/BURST/ZONE/AURA/SUMMON/MORPH) | 6 new entity classes + renderers | 7 days | SpellForm |
| Implement all 22 behavior mechanics in ProjectileSpellEntity | ProjectileSpellEntity.java | 5 days | SpellBehavior |
| Implement spell evolution effects | PlayerEvolutionData.java, SpellCastEventHandler.java | 3 days | Phase 0 evo |
| Implement spell drift system | SpellCastEventHandler.java + biome JSON | 2 days | Biome atom tags |
| Build Tome Study/Discovery system | WeaveLibraryScreen.java, NetworkHandler | 4 days | — |
| Evolve Grimoire UI for expanded atom slots | GrimoireScreen.java | 3 days | — |
| Implement Magic Circle unlock progression | Various handler files | 2 days | PlayerAtomData |

### Phase 2: Aura System (Weeks 4-5)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Implement all 24 aura techniques | PlayerAuraData.java + 24 technique handlers | 5 days | Phase 0 aura |
| Add aura HUD pool bar + mode display | AuraHUD.java enhancements | 2 days | — |
| Implement aura visual manifestation (wings/crown) | AuraManifestationLayer.java (GeckoLib) | 4 days | GeckoLib |
| Add aura mode keybind toggle | KeybindRegistry.java | 1 day | — |
| Aura cross-system synergy hooks | ModEvents.java | 2 days | Phase 0 |

### Phase 3: Martial Arts System (Weeks 5-8)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build WeaponMasteryData capability | 4 files (data/provider/storage) | 2 days | — |
| Implement 12 stances with stance abilities | 12 stance handler classes | 6 days | WeaponMastery |
| Build Master NPC system (12 NPCs) | 12 NPC entity classes + AI goals | 7 days | — |
| Implement Master test challenges | Per-master quest/test handlers | 5 days | Master NPCs |
| Build Combo system (15 moves + 7 finishers) | ComboHandler.java, KeybindRegistry.java | 5 days | Stances |
| Build Martial Art Creator UI | MartialArtCreatorScreen.java | 4 days | WeaponMastery > 100% |
| Implement Saintly Arts (7 passives) | 7 passive effect handlers | 3 days | WeaponMastery > 200% |
| Epic Fight integration (optional) | Animation XML files, event hooks | 5 days | Epic Fight mod |

### Phase 4: Enemies & Rarity (Weeks 6-8)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build Rarity Score Engine full evaluation | RarityScoreEngine.java | 2 days | Moon+Weather+Strain |
| Implement rarity visual cascade (all 7 tiers) | RarityVisualHandler.java | 4 days | RarityScore |
| Implement rarity death effects (Scar/Tombstone/Rift) | RarityDeathHandler.java | 4 days | RarityScore |
| Implement 4 enemy categories + AI goals | 4 goal classes, entity mixins | 4 days | — |
| Implement enemy memory + Nemesis system | EnemyMemoryData (chunk SavedData) | 3 days | — |
| Build procedural boss generator | BossGenerator.java | 5 days | ChunkAtomData |
| Implement boss mechanics (phases, telegraphs, scaling) | BossEntity.java | 4 days | BossGenerator |

### Phase 5: Pet System (Weeks 7-9)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build PetData capability | 4 files + PetEntity.java | 3 days | — |
| Implement deterministic taming (4 conditions) | PetTameHandler.java | 2 days | Aura rank |
| Build pet evolution system (3 forks × 3 tiers) | PetEvolutionScreen.java | 3 days | PetData |
| Implement bond system (gates at 200/500/800) | PetData.java | 2 days | PetData |
| Implement mount system (Ground/Aquatic/Flying) | MountHandler.java | 3 days | Bond system |
| Implement pet death + Shrine of Memory | MemorialTagItem.java, shrine interaction | 3 days | — |
| GeckoLib pet models (Ashfang, Dragon, Merhorse) | .geo.json + .animation.json | 5 days | GeckoLib |

### Phase 6: Faction System (Weeks 8-10)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build FactionData capability | 4 files | 2 days | — |
| Build FactionWorldData (majors + minors) | FactionWorldData.java (WorldSavedData) | 3 days | — |
| Implement 6 faction capitals (structure placement) | NBT files + worldgen hooks | 5 days | — |
| Implement faction reputation system | FactionData.java + quest handlers | 3 days | FactionData |
| Implement minor faction power drift | FactionWorldData.java | 2 days | — |
| Minecolonies integration (village tiers, happiness, guardian pets) | MinecoloniesAPI hooks | 5 days | Minecolonies mod |

### Phase 7: World Systems (Weeks 9-12)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build MoonPhaseData (8-phase cycle, SavedData) | MoonPhaseData.java | 2 days | — |
| Build ChunkAtomData (per-chunk concentration) | ChunkAtomData.java | 3 days | — |
| Implement 6 weather types | 6 weather event classes | 5 days | ChunkAtomData |
| Build Weather Vane block | WeatherVaneBlock.java + BER | 2 days | Weather |
| Create biome atom JSON mappings | data/weave/biome_atoms/*.json | 3 days | — |
| Implement Atom Well block fully | AtomWellBlock.java (rewrite) | 3 days | ChunkAtomData |
| Build global event system (Weave Fractures) | GlobalEventData.java + scheduler | 3 days | All world systems |
| Create Mod integration (trains, cargo, combat trains) | CreateAPI event hooks | 7 days | Create mod |

### Phase 8: NPC Companions (Weeks 10-13)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build NPC companion entity + recruitment | NPCCompanionEntity.java | 4 days | — |
| Implement talent ranks (Common→Legendary) | CompanionData.java | 2 days | NPC entity |
| Implement NPC magic learning (atom absorption + tome teaching) | CompanionData.java + events | 4 days | Atom system |
| Implement NPC AI roles (Vanguard/Blaster/Warden/Skirmisher) | 4 AI goal classes | 3 days | NPC entity |
| Build personality matrix (3 axes, drift) | PersonalityData.java | 2 days | — |
| Build offline simulation (hourly encounters) | OfflineSimData.java (WorldSavedData) + scheduler | 5 days | All NPC systems |
| Implement NPC permadeath + shrine | NPCDeathHandler.java | 3 days | Shrine of Memory |

### Phase 9: Endgame Systems (Weeks 11-14)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Build SLP Data capability + earn hooks | SLPData.java + ModEvents.java | 2 days | — |
| Implement Reincarnation system | ReincarnationHandler.java + AncestorNPC.java | 5 days | SLP system |
| Implement Ascension + Hall of Heroes | AscensionHandler.java + HallOfHeroesData.java | 3 days | Pillars |
| Implement Pillar soft-cap and prestige perks | PillarData.java | 2 days | — |
| Implement Dynamic Difficulty | ServerTickHandler.java | 1 day | — |
| Implement Tier-2 Composite discovery | Composite.java extension | 2 days | Composite system |
| Implement Cosmic spell sentience | CosmicSpellHandler.java | 3 days | Rarity + Spell system |
| Build Hall of Heroes UI | HallOfHeroesScreen.java | 3 days | Ascension |
| Build Weave Nexus hub area | WeaveNexus.java + worldgen | 4 days | All endgame |

### Phase 10: Items & Equipment (Weeks 12-14)

| Task | Files | Effort | Depends On |
|------|-------|--------|------------|
| Implement Ego item system (8 personalities, 4 levels) | EgoItemHandler.java | 4 days | — |
| Implement procedural name generation system | NameGenerator.java + JSON word tables | 3 days | — |
| Implement complete rarity cascade (discovery chain) | RarityCascadeHandler.java | 3 days | All systems |
| Build armor set bonus effect handlers (6 elements) | ArmorSetBonusHandler.java (rewrite) | 3 days | — |
| Final lang file (all items, abilities, ranks, systems) | en_us.json | 3 days | All systems |

### Phase 11: Polish & Balance (Weeks 14-16)

| Task | Effort | Depends On |
|------|--------|------------|
| Number tuning pass (strain rates, mana costs, damage scaling, XP curves) | 5 days | All systems |
| Performance optimization (capability sync, chunk data, offline sim) | 3 days | All systems |
| Sound design (80+ sound events, atom hum, weather loops) | 5 days | All systems |
| Particle tuning (50+ variants, code-drawn, atom colored) | 4 days | All systems |
| Bug fixing pass (all edge cases, error handling) | 5 days | All systems |
| Compatibility testing (all optional mods, with/without) | 3 days | All systems |
| Final documentation (README, wiki, config guide) | 3 days | All systems |

---

## TOTAL ESTIMATE

| Phase | Weeks | Description |
|-------|-------|-------------|
| 0: Core Fixes | 2 | Make existing code actually work |
| 1: Magic | 4 | 30 forms, 22 behaviors, tomes, composites |
| 2: Aura | 2 | 24 techniques, visual manifestation |
| 3: Martial Arts | 4 | 12 stances, masters, combos, finishers |
| 4: Enemies | 3 | Rarity, bosses, nemesis, AI goals |
| 5: Pets | 3 | Taming, evolution, bond, mounts |
| 6: Factions | 3 | Majors, minors, reputation, minecolonies |
| 7: World | 4 | Moon, weather, biomes, atom wells, fractures |
| 8: NPCs | 4 | Companions, personalities, offline sim |
| 9: Endgame | 4 | SLP, reincarnation, ascension, hall of heroes |
| 10: Items | 3 | Ego, names, rarity cascade, armor bonuses |
| 11: Polish | 3 | Balance, performance, sound, particles |
| **TOTAL** | **39 weeks (~10 months)** | |

---

*This is the complete Chronicles of the Weave design document. Every system is connected through the 24 atoms. Every choice a player makes affects their entire build. The world persists, grows, and tells stories without you. This is the Weave.*