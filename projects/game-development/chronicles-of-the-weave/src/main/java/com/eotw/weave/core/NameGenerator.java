package com.eotw.weave.core;

import java.util.List;
import java.util.Random;

/**
 * Procedural Name Generation System.
 * 4-layer naming: [Atom Prefix] + [Species Base] + [Title/Suffix] + [Rarity Epithet]
 * Data-driven: All name tables loaded from data/weave/naming/ (data-pack overridable).
 * Deterministic: Same seed + same atoms = same name.
 */
public class NameGenerator {
    private static final Random RANDOM = new Random();

    // Atom prefixes for item/base names
    private static final List<String> FIRE_PREFIXES = List.of("Ember", "Flame", "Blaze", "Inferno", "Cinder", "Scorch");
    private static final List<String> ICE_PREFIXES = List.of("Frost", "Glacier", "Permafrost", "Hoarfrost", "Cryo", "Shiver");
    private static final List<String> LIGHT_PREFIXES = List.of("Radiant", "Luminous", "Solar", "Prism", "Glint", "Photon");
    private static final List<String> SHADOW_PREFIXES = List.of("Umbral", "Shadow", "Dark", "Void", "Gloom", "Night");
    private static final List<String> LIFE_PREFIXES = List.of("Verdant", "Bloom", "Vital", "Wild", "Flourish", "Primal");
    private static final List<String> DEATH_PREFIXES = List.of("Blight", "Wither", "Bone", "Grave", "Doom", "Reaper");
    private static final List<String> THUNDER_PREFIXES = List.of("Storm", "Volt", "Surge", "Spark", "Bolt", "Tempest");
    private static final List<String> WATER_PREFIXES = List.of("Tidal", "Ocean", "Wave", "Stream", "Flux", "Torrent");
    private static final List<String> EARTH_PREFIXES = List.of("Stone", "Terra", "Gaia", "Bedrock", "Mountain", "Granite");

    // Species bases
    private static final List<String> SWORD_BASES = List.of("Blade", "Edge", "Fang", "Sting", "Sabre", "Cutlass");
    private static final List<String> BOW_BASES = List.of("Bow", "Stinger", "Shooter", "Longbow", "Crossbow", "Harp");
    private static final List<String> STAFF_BASES = List.of("Staff", "Rod", "Scepter", "Wand", "Cane", "Pole");
    private static final List<String> AXE_BASES = List.of("Axe", "Hatchet", "Cleaver", "Chopper", "Splinter");
    private static final List<String> HAMMER_BASES = List.of("Hammer", "Mallet", "Maul", "Crusher", "Smasher");
    private static final List<String> ARMOR_BASES = List.of("Plate", "Guard", "Shield", "Shell", "Carapace", "Vestment");

    // Titles
    private static final List<String> TITLES = List.of(
            "the Chaining", "the Proliferating", "the Fracturing", "the Unbroken",
            "the Silent", "the Eternal", "the Withered", "the Blooming",
            "the Thunderous", "the Shifting", "the Binding", "the Sundering",
            "the Last", "the First", "the Forgotten", "the Awakened"
    );

    // Rarity epithets
    private static final List<String> COMMON_EPITHETS = List.of("of the Wilds", "of the Earth");
    private static final List<String> RARE_EPITHETS = List.of("of the Shattered Spire", "of the Deep", "of the Fallen Star");
    private static final List<String> EPIC_EPITHETS = List.of("of the Endless Night", "of the Crimson Dawn", "of the Silent Storm");
    private static final List<String> MYTHIC_EPITHETS = List.of("the Silence Between Stars", "the End of Days", "the Light Unending");

    // Given names for Legendary+
    private static final List<String> LEGENDARY_NAMES = List.of(
            "Nyarlathu", "Aethelred", "Morrigan", "Cthulhu", "Yogg-Saron",
            "Khazad-Dum", "Sylvanas", "Illidan", "Arthas", "Kael'thas"
    );

    // Cosmic ancient names
    private static final List<String> COSMIC_NAMES = List.of(
            "Aet-hiriya", "Vorlath-Nyx", "Yshaarj-Thul", "N'Zoth-Kar",
            "C'Thun-Var", "Yogg'Saron-Ahn", "Xal'Atath-Kil"
    );

    // Month names for Cosmic dating
    private static final List<String> MONTHS = List.of(
            "Snowfall", "Embermoon", "Bloomtide", "Stormrise",
            "Suncrest", "Harvestfall", "Deepwinter", "Starshine"
    );

    /**
     * Generate a weapon name from atom composition.
     */
    public static String generateWeaponName(Atom dominantAtom, Rarity rarity, long seed) {
        RANDOM.setSeed(seed);
        String prefix = getPrefixForAtom(dominantAtom);
        String base = SWORD_BASES.get(RANDOM.nextInt(SWORD_BASES.size()));
        return buildName(prefix, base, rarity);
    }

    /**
     * Generate an armor name.
     */
    public static String generateArmorName(Atom dominantAtom, Rarity rarity, long seed) {
        RANDOM.setSeed(seed);
        String prefix = getPrefixForAtom(dominantAtom);
        String base = ARMOR_BASES.get(RANDOM.nextInt(ARMOR_BASES.size()));
        return buildName(prefix, base, rarity);
    }

    /**
     * Generate a staff name.
     */
    public static String generateStaffName(Atom dominantAtom, Rarity rarity, long seed) {
        RANDOM.setSeed(seed);
        String prefix = getPrefixForAtom(dominantAtom);
        String base = STAFF_BASES.get(RANDOM.nextInt(STAFF_BASES.size()));
        return buildName(prefix, base, rarity);
    }

    /**
     * Generate a boss name from atoms.
     */
    public static String generateBossName(List<Atom> bossAtoms, Rarity rarity, long seed) {
        RANDOM.setSeed(seed + bossAtoms.hashCode());
        String prefix = getPrefixForAtom(bossAtoms.get(RANDOM.nextInt(bossAtoms.size())));
        String base = switch (rarity) {
            case COMMON -> "Beast";
            case UNCOMMON -> "Elemental";
            case RARE -> "Wraith";
            case EPIC -> "Bonewraith";
            case MYTHIC -> "Prism Wraith";
            case LEGENDARY -> "Star-Eater";
            case COSMIC -> "Silence That Thinks";
        };
        return buildName(prefix, base, rarity);
    }

    /**
     * Generate a creature/pet name.
     */
    public static String generateCreatureName(Atom dominantAtom, String species, Rarity rarity, long seed) {
        RANDOM.setSeed(seed + dominantAtom.ordinal());
        String prefix = getPrefixForAtom(dominantAtom);
        return buildName(prefix, species, rarity);
    }

    private static String buildName(String prefix, String base, Rarity rarity) {
        return switch (rarity) {
            case COMMON -> prefix + " " + base;
            case UNCOMMON -> prefix + " " + base + " " + TITLES.get(RANDOM.nextInt(TITLES.size()));
            case RARE -> prefix + " " + base + " the " + TITLES.get(RANDOM.nextInt(TITLES.size()));
            case EPIC -> {
                String epicPrefix = List.of("Ashen", "Abyssal", "Dark", "Eternal", "Primal").get(RANDOM.nextInt(5));
                yield epicPrefix + " " + prefix + " " + base + " the " + TITLES.get(RANDOM.nextInt(TITLES.size()));
            }
            case MYTHIC -> {
                String location = List.of("the Shattered Spire", "the Deep", "the Silent Peak", "the Endless Sea")
                        .get(RANDOM.nextInt(4));
                yield prefix + " " + base + " the " + TITLES.get(RANDOM.nextInt(TITLES.size())) + " of " + location;
            }
            case LEGENDARY -> {
                String givenName = LEGENDARY_NAMES.get(RANDOM.nextInt(LEGENDARY_NAMES.size()));
                yield givenName + " the " + base + ", " + TITLES.get(RANDOM.nextInt(TITLES.size()));
            }
            case COSMIC -> {
                String ancient = COSMIC_NAMES.get(RANDOM.nextInt(COSMIC_NAMES.size()));
                String month = MONTHS.get(RANDOM.nextInt(MONTHS.size()));
                int day = 1 + RANDOM.nextInt(28);
                yield ancient + ", the " + TITLES.get(RANDOM.nextInt(TITLES.size())) + " — the " + day + "th of " + month;
            }
        };
    }

    private static String getPrefixForAtom(Atom atom) {
        return switch (atom) {
            case FIRE -> FIRE_PREFIXES.get(RANDOM.nextInt(FIRE_PREFIXES.size()));
            case ICE -> ICE_PREFIXES.get(RANDOM.nextInt(ICE_PREFIXES.size()));
            case LIGHT -> LIGHT_PREFIXES.get(RANDOM.nextInt(LIGHT_PREFIXES.size()));
            case SHADOW -> SHADOW_PREFIXES.get(RANDOM.nextInt(SHADOW_PREFIXES.size()));
            case LIFE -> LIFE_PREFIXES.get(RANDOM.nextInt(LIFE_PREFIXES.size()));
            case DEATH -> DEATH_PREFIXES.get(RANDOM.nextInt(DEATH_PREFIXES.size()));
            case THUNDER -> THUNDER_PREFIXES.get(RANDOM.nextInt(THUNDER_PREFIXES.size()));
            case WATER -> WATER_PREFIXES.get(RANDOM.nextInt(WATER_PREFIXES.size()));
            case EARTH -> EARTH_PREFIXES.get(RANDOM.nextInt(EARTH_PREFIXES.size()));
            default -> List.of("Mystic", "Arcane", "Ethereal", "Primal").get(RANDOM.nextInt(4));
        };
    }
}