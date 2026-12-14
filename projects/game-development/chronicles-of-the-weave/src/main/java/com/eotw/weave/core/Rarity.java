package com.eotw.weave.core;

/**
 * Universal rarity tiers for all entities, items, spells, pets, and drops.
 * Rarity is computed from a score — how many rare conditions aligned to produce this result.
 * Higher tiers never mean "bigger numbers" — they mean "entirely new mechanics."
 */
public enum Rarity {
    COMMON(0, 0.50f, 0xFFFFFF, "Common", 1.0f, 0),
    UNCOMMON(1, 0.75f, 0x55FF55, "Uncommon", 1.5f, 1),
    RARE(2, 0.90f, 0x5555FF, "Rare", 2.5f, 2),
    EPIC(3, 0.97f, 0xAA00AA, "Epic", 5.0f, 3),
    MYTHIC(4, 0.99f, 0xFFAA00, "Mythic", 12.0f, 4),
    LEGENDARY(5, 0.999f, 0xFF5555, "Legendary", 25.0f, 5),
    COSMIC(6, 0.9999f, 0xFF00FF, "Cosmic", 50.0f, 6);

    private final int scoreNeeded;           // How many rare conditions must align
    private final float probabilityThreshold; // Upper bound for this tier
    private final int colorHex;              // Color for item names, particles, glows
    private final String displayName;         // Human-readable name
    private final float statMultiplier;       // HP/damage multiplier for creatures/items
    private final int bonusAbilities;         // Extra abilities unlocked at this tier

    Rarity(int scoreNeeded, float probabilityThreshold, int colorHex, 
           String displayName, float statMultiplier, int bonusAbilities) {
        this.scoreNeeded = scoreNeeded;
        this.probabilityThreshold = probabilityThreshold;
        this.colorHex = colorHex;
        this.displayName = displayName;
        this.statMultiplier = statMultiplier;
        this.bonusAbilities = bonusAbilities;
    }

    public int getScoreNeeded() { return scoreNeeded; }
    public float getProbabilityThreshold() { return probabilityThreshold; }
    public int getColorHex() { return colorHex; }
    public String getDisplayName() { return displayName; }
    public float getStatMultiplier() { return statMultiplier; }
    public int getBonusAbilities() { return bonusAbilities; }

    /** Returns the display name wrapped in Minecraft color code (§). */
    public String getColoredDisplay() {
        return "§" + Integer.toHexString(colorHex & 0xFFFFFF) + displayName;
    }

    /**
     * Computes a rarity from a score.
     * Score 0-1 = COMMON, 2 = UNCOMMON, 3 = RARE, 4 = EPIC, 5 = MYTHIC, 6 = LEGENDARY, 7+ = COSMIC
     */
    public static Rarity fromScore(int score) {
        Rarity[] rarities = values();
        for (int i = rarities.length - 1; i >= 0; i--) {
            if (score >= rarities[i].scoreNeeded) {
                return rarities[i];
            }
        }
        return COMMON;
    }

    /**
     * Returns an integer representation for NBT storage.
     */
    public int getId() { return ordinal(); }

    public static Rarity fromId(int id) {
        Rarity[] rarities = values();
        if (id >= 0 && id < rarities.length) return rarities[id];
        return COMMON;
    }

    /**
     * Returns whether this rarity triggers server-wide effects.
     */
    public boolean isServerEvent() {
        return this == MYTHIC || this == LEGENDARY || this == COSMIC;
    }

    /**
     * Returns whether this rarity permanently changes the world.
     */
    public boolean isWorldAltering() {
        return this == LEGENDARY || this == COSMIC;
    }
}