package com.eotw.weave.core;

import java.util.Arrays;
import java.util.List;

/**
 * All playable races. Seeded selection — player sees 5 random entries
 * from this enum determined by (worldSeed XOR playerUUID hashCode).
 */
public enum Race {
    // ── Base Races ─────────────────────────────────────────────────────────────

    IGNIS(
        "Ignis",
        "Born from volcanic rifts, the Ignis carry embers in their veins.",
        new AtomBonus[]{ new AtomBonus(Atom.FIRE, 0.08f), new AtomBonus(Atom.RADIANT, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.WATER, 0.5f), new AtomCap(Atom.ICE, 0.5f) },
        "Ignition Aura",
        "Enemies within 3 blocks take 0.5 fire damage per second.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.FIRE)
    ),
    AQUAN(
        "Aquan",
        "Shaped by deep ocean currents, Aquans read the flow of battle.",
        new AtomBonus[]{ new AtomBonus(Atom.WATER, 0.08f), new AtomBonus(Atom.ICE, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.FIRE, 0.5f) },
        "Tidal Pull",
        "On spell hit, pull target 2 blocks toward you.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.HOMING, 1, Atom.WATER)
    ),
    VEILBORN(
        "Veilborn",
        "The Veilborn slip between light and dark with practiced ease.",
        new AtomBonus[]{ new AtomBonus(Atom.SHADOW, 0.08f), new AtomBonus(Atom.VOID, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.RADIANT, 0.5f) },
        "Shroud Step",
        "Become invisible for 2s after casting a Shadow spell.",
        new SpellDNATemplate(SpellForm.BURST, SpellBehavior.DIRECT, 1, Atom.SHADOW)
    ),
    THORNWALKER(
        "Thornwalker",
        "Ancient forest-kin who remember the world before iron.",
        new AtomBonus[]{ new AtomBonus(Atom.EARTH, 0.08f), new AtomBonus(Atom.LIFE, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.SPACE, 0.5f) },
        "Regrowth",
        "Slowly regenerate 0.5 HP/sec while standing on natural ground.",
        new SpellDNATemplate(SpellForm.ZONE, SpellBehavior.LINGER, 1, Atom.EARTH)
    ),
    STORMCALLER(
        "Stormcaller",
        "Children of the storm front. They become the conductor.",
        new AtomBonus[]{ new AtomBonus(Atom.THUNDER, 0.08f), new AtomBonus(Atom.AIR, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.EARTH, 0.5f) },
        "Static Field",
        "Nearby enemies periodically receive chain lightning (1 dmg, 5-block radius).",
        new SpellDNATemplate(SpellForm.BEAM, SpellBehavior.DIRECT, 1, Atom.THUNDER)
    ),
    SANGUINE(
        "Sanguine",
        "Blood is currency. The Sanguine spend it freely.",
        new AtomBonus[]{ new AtomBonus(Atom.BLOOD, 0.08f), new AtomBonus(Atom.CHAOS, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.SPIRIT, 0.5f) },
        "Bloodthirst",
        "Each kill restores 0.02 fluency in your dominant atom.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.BLOOD)
    ),
    CRYSTALMIND(
        "Crystalmind",
        "Precise to a fault, they perceive patterns in chaos.",
        new AtomBonus[]{ new AtomBonus(Atom.CRYSTAL, 0.08f), new AtomBonus(Atom.MIND, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.CHAOS, 0.5f) },
        "Refraction",
        "20% chance to reflect incoming projectile spells.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.SPLIT, 1, Atom.CRYSTAL)
    ),
    SPECTRE(
        "Spectre",
        "They walk with one foot in the afterlife.",
        new AtomBonus[]{ new AtomBonus(Atom.SPIRIT, 0.08f), new AtomBonus(Atom.TIME, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.METAL, 0.5f) },
        "Phase Step",
        "Reduce fall damage by 80%. Slow fall for 1s after any jump.",
        new SpellDNATemplate(SpellForm.AURA, SpellBehavior.LINGER, 1, Atom.SPIRIT)
    ),
    IRONBORN(
        "Ironborn",
        "The Ironborn were forged, not born.",
        new AtomBonus[]{ new AtomBonus(Atom.METAL, 0.08f), new AtomBonus(Atom.EARTH, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.SHADOW, 0.5f) },
        "Tempered",
        "Passively reduce all physical damage taken by 15%.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.BOUNCE, 1, Atom.METAL)
    ),
    VOIDWALKER(
        "Voidwalker",
        "They came from the space between stars.",
        new AtomBonus[]{ new AtomBonus(Atom.VOID, 0.08f), new AtomBonus(Atom.SPACE, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.LIFE, 0.5f) },
        "Nullfield",
        "Reflect the next incoming spell once every 60 seconds.",
        new SpellDNATemplate(SpellForm.ZONE, SpellBehavior.DIRECT, 1, Atom.VOID)
    ),

    // ── New Races from Markdown ───────────────────────────────────────────────

    HUMAN(
        "Human",
        "To be human is to be born without a destiny, and to create one.",
        new AtomBonus[]{ new AtomBonus(Atom.ORDER, 0.04f), new AtomBonus(Atom.MIND, 0.04f) },
        new AtomCap[]{},
        "Adaptive Learner",
        "15% faster skill mastery gain.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.ORDER)
    ),
    ELF(
        "Elf",
        "We heard the stars sing before the mountains awoke.",
        new AtomBonus[]{ new AtomBonus(Atom.LIFE, 0.06f), new AtomBonus(Atom.SPIRIT, 0.06f) },
        new AtomCap[]{ new AtomCap(Atom.DEATH, 0.5f) },
        "Verdant Soul",
        "+10% movement speed in forests, night vision.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.HOMING, 1, Atom.LIFE)
    ),
    DWARF(
        "Dwarf",
        "We carve our legacy from living stone.",
        new AtomBonus[]{ new AtomBonus(Atom.EARTH, 0.08f), new AtomBonus(Atom.METAL, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.AIR, 0.5f) },
        "Stone Blood",
        "+30% mining yield, 25% fire resistance.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.EARTH)
    ),
    ORC(
        "Orc",
        "Blood is the ink of our story.",
        new AtomBonus[]{ new AtomBonus(Atom.BLOOD, 0.08f), new AtomBonus(Atom.CHAOS, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.SPIRIT, 0.5f) },
        "Blood Rage",
        "+20% damage when HP < 30%.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.BLOOD)
    ),
    DRAGONBORN(
        "Dragonborn",
        "The fire of our ancestors burns in our chest.",
        new AtomBonus[]{ new AtomBonus(Atom.FIRE, 0.08f), new AtomBonus(Atom.RADIANT, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.ICE, 0.5f) },
        "Elemental Heart",
        "Fists deal elemental damage.",
        new SpellDNATemplate(SpellForm.BEAM, SpellBehavior.DIRECT, 1, Atom.FIRE)
    ),
    BEASTFOLK(
        "Beastfolk",
        "We run with the pack, and the pack never leaves.",
        new AtomBonus[]{ new AtomBonus(Atom.LIFE, 0.06f), new AtomBonus(Atom.AIR, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.VOID, 0.5f) },
        "Pack Instinct",
        "+5% stats per party member.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.LIFE)
    ),
    AVIAN(
        "Avian",
        "The sky is our true home.",
        new AtomBonus[]{ new AtomBonus(Atom.AIR, 0.08f), new AtomBonus(Atom.THUNDER, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.EARTH, 0.5f) },
        "Featherfall",
        "Glide, +10% air magic.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.AIR)
    ),
    MERFOLK(
        "Merfolk",
        "The tide carries our voices.",
        new AtomBonus[]{ new AtomBonus(Atom.WATER, 0.08f), new AtomBonus(Atom.ICE, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.FIRE, 0.5f) },
        "Aquatic",
        "Water breathing, +30% swim speed.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.HOMING, 1, Atom.WATER)
    ),
    ARACHNE(
        "Arachne",
        "We weave our destiny.",
        new AtomBonus[]{ new AtomBonus(Atom.SHADOW, 0.06f), new AtomBonus(Atom.POISON, 0.06f) },
        new AtomCap[]{ new AtomCap(Atom.LIGHT, 0.5f) },
        "Wall Crawler",
        "Climb any surface.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.SHADOW)
    ),
    SERPENTINE(
        "Serpentine",
        "Wisdom coils in the scales.",
        new AtomBonus[]{ new AtomBonus(Atom.POISON, 0.08f), new AtomBonus(Atom.MIND, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.RADIANT, 0.5f) },
        "Slither",
        "+30% swim speed, no leg armour.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.POISON)
    ),
    FAE(
        "Fae",
        "We dance on the edge of dreams.",
        new AtomBonus[]{ new AtomBonus(Atom.SPIRIT, 0.08f), new AtomBonus(Atom.TIME, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.METAL, 0.5f) },
        "Tiny Size",
        "+50% evasion, enter small spaces.",
        new SpellDNATemplate(SpellForm.AURA, SpellBehavior.LINGER, 1, Atom.SPIRIT)
    ),
    GIANTKIN(
        "Giantkin",
        "The earth trembles at our step.",
        new AtomBonus[]{ new AtomBonus(Atom.EARTH, 0.08f), new AtomBonus(Atom.BODY, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.AIR, 0.5f) },
        "Colossal",
        "Knockback immunity, +50% carry.",
        new SpellDNATemplate(SpellForm.BURST, SpellBehavior.DIRECT, 1, Atom.EARTH)
    ),
    GOLEM(
        "Golem",
        "We were made, but we choose to live.",
        new AtomBonus[]{ new AtomBonus(Atom.METAL, 0.08f), new AtomBonus(Atom.ORDER, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.CHAOS, 0.5f) },
        "Repair Mode",
        "Eat ore to heal, immune poison/bleed.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.BOUNCE, 1, Atom.METAL)
    ),
    SLIMEFOLK(
        "Slimefolk",
        "We are what we consume.",
        new AtomBonus[]{ new AtomBonus(Atom.WATER, 0.06f), new AtomBonus(Atom.POISON, 0.06f) },
        new AtomCap[]{ new AtomCap(Atom.FIRE, 0.5f) },
        "Amorphous",
        "50% fall damage, squeeze through grates.",
        new SpellDNATemplate(SpellForm.PROJECTILE, SpellBehavior.DIRECT, 1, Atom.WATER)
    ),
    UNDEAD(
        "Undead",
        "Death is only the beginning.",
        new AtomBonus[]{ new AtomBonus(Atom.DEATH, 0.08f), new AtomBonus(Atom.SHADOW, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.LIFE, 0.5f) },
        "Unnatural",
        "No hunger/thirst, heal from darkness.",
        new SpellDNATemplate(SpellForm.BURST, SpellBehavior.DIRECT, 1, Atom.DEATH)
    ),
    SHADOW_TOUCHED(
        "Shadow Touched",
        "We walk between light and nightmare.",
        new AtomBonus[]{ new AtomBonus(Atom.VOID, 0.08f), new AtomBonus(Atom.SHADOW, 0.04f) },
        new AtomCap[]{ new AtomCap(Atom.LIGHT, 0.5f) },
        "Darkness Cloak",
        "Invisible in shadows, burn in sunlight.",
        new SpellDNATemplate(SpellForm.AURA, SpellBehavior.LINGER, 1, Atom.VOID)
    ),
    TRUE_DRAGON(
        "True Dragon",
        "We are the memory of the world.",
        new AtomBonus[]{ new AtomBonus(Atom.FIRE, 0.06f), new AtomBonus(Atom.RADIANT, 0.06f) },
        new AtomCap[]{ new AtomCap(Atom.VOID, 0.5f) },
        "Ancient Form",
        "Grow with age/XP, natural armour.",
        new SpellDNATemplate(SpellForm.BEAM, SpellBehavior.DIRECT, 1, Atom.FIRE)
    );

    // ── Fields ────────────────────────────────────────────────────────────────
    private final String displayName;
    private final String lore;
    private final AtomBonus[] atomBonuses;
    private final AtomCap[] atomCaps;
    private final String traitName;
    private final String traitDescription;
    private final SpellDNATemplate starterSpell;

    Race(String displayName, String lore, AtomBonus[] atomBonuses, AtomCap[] atomCaps,
         String traitName, String traitDescription, SpellDNATemplate starterSpell) {
        this.displayName = displayName;
        this.lore = lore;
        this.atomBonuses = atomBonuses;
        this.atomCaps = atomCaps;
        this.traitName = traitName;
        this.traitDescription = traitDescription;
        this.starterSpell = starterSpell;
    }

    public String getDisplayName() { return displayName; }
    public String getLore() { return lore; }
    public AtomBonus[] getAtomBonuses() { return atomBonuses; }
    public AtomCap[] getAtomCaps() { return atomCaps; }
    public String getTraitName() { return traitName; }
    public String getTraitDescription() { return traitDescription; }
    public SpellDNATemplate getStarterSpell() { return starterSpell; }

    /** Select 5 deterministic races for a player. Seed = worldSeed XOR playerUUIDMost. */
    public static List<Race> selectPoolFor(long worldSeed, long playerUUIDMost) {
        long seed = worldSeed ^ playerUUIDMost;
        java.util.Random rand = new java.util.Random(seed);
        Race[] all = values();
        Race[] copy = Arrays.copyOf(all, all.length);
        for (int i = copy.length - 1; i > 0; i--) {
            int j = rand.nextInt(i + 1);
            Race tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return Arrays.asList(Arrays.copyOf(copy, 5));
    }

    // ── Inner record types ────────────────────────────────────────────────────

    public record AtomBonus(Atom atom, float bonus) {}
    public record AtomCap(Atom atom, float cap) {}

    /** Lightweight descriptor for the starter spell DNA. */
    public record SpellDNATemplate(SpellForm form, SpellBehavior behavior, int circle, Atom primaryAtom) {
        public SpellDNA build(float fluency) {
            SpellDNA dna = new SpellDNA();
            dna.setForm(form.name());
            dna.setBehavior(behavior.name());
            dna.setCircle(circle);
            dna.setAtomFluency(primaryAtom, fluency);
            return dna;
        }
    }
}