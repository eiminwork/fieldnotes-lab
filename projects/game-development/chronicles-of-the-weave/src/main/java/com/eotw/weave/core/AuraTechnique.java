package com.eotw.weave.core;

/**
 * Aura Techniques — 24 combat abilities unlocked by Aura Rank.
 * Cost aura pool (not mana). Usable while holding any item including weapons.
 * This is what makes "pure aura" a viable combat build.
 */
public enum AuraTechnique {
    // MORTAL rank (2 techniques)
    AURA_PULSE("Aura Pulse", AuraRank.MORTAL, 10, "Push enemies back 3 blocks", "AIR"),
    AURA_SENSE("Aura Sense", AuraRank.MORTAL, 5, "Highlight living entities 20 blocks", "MIND"),

    // IRON rank (2 techniques)
    AURA_STEP("Aura Step", AuraRank.IRON, 15, "Dash 5 blocks forward, leave afterimage", "AIR"),
    AURA_CLAP("Aura Clap", AuraRank.IRON, 20, "Deal damage to enemies directly in front", "THUNDER"),

    // BRONZE rank (2 techniques)
    AURA_SLAM("Aura Slam", AuraRank.BRONZE, 25, "Ground pound, 3-block AoE, knockback", "EARTH"),
    AURA_LEAP("Aura Leap", AuraRank.BRONZE, 20, "Leap 8 blocks up/forward", "AIR"),

    // SILVER rank (2 techniques)
    AURA_BARRIER("Aura Barrier", AuraRank.SILVER, 30, "Absorb 60% damage for 3 seconds", "EARTH"),
    AURA_PULL("Aura Pull", AuraRank.SILVER, 20, "Pull one enemy toward you", "VOID"),

    // GOLD rank (2 techniques)
    AURA_PROJECTION("Aura Projection", AuraRank.GOLD, 40, "Hurl condensed aura blade (ranged, 15 blocks)", "LIGHT"),
    AURA_SPEED("Aura Speed", AuraRank.GOLD, 25, "+50% movement speed while active (per second)", "AIR"),

    // DIAMOND rank (3 techniques)
    AURA_WINGS("Aura Wings", AuraRank.DIAMOND, 60, "5-second flight + 50% speed", "AIR+SPACE"),
    AURA_NOVA("Aura Nova", AuraRank.DIAMOND, 50, "6-block AoE explosion centered on caster", "LIGHT"),
    AURA_GRASP("Aura Grasp", AuraRank.DIAMOND, 30, "Hold an enemy in place for 3 seconds", "SPACE"),

    // SAINT rank (3 techniques)
    AURA_STORM("Aura Storm", AuraRank.SAINT, 10, "Continuous 8-block AoE damage+slow around caster (per second)", "ALL"),
    AURA_RESURRECTION("Aura Resurrection", AuraRank.SAINT, 999, "Revive yourself once on death (5 min cooldown)", "LIFE+SPIRIT"),
    AURA_MANIFESTATION("Aura Manifestation", AuraRank.SAINT, 60, "Fully materialized aura entity fights beside you (per second)", "ALL");

    private final String displayName;
    private final AuraRank requiredRank;
    private final int auraCost;
    private final String description;
    private final String atomAffinity;

    AuraTechnique(String displayName, AuraRank requiredRank, int auraCost, String description, String atomAffinity) {
        this.displayName = displayName;
        this.requiredRank = requiredRank;
        this.auraCost = auraCost;
        this.description = description;
        this.atomAffinity = atomAffinity;
    }

    public String getDisplayName() { return displayName; }
    public AuraRank getRequiredRank() { return requiredRank; }
    public int getAuraCost() { return auraCost; }
    public String getDescription() { return description; }
    public String getAtomAffinity() { return atomAffinity; }

    public static AuraTechnique fromString(String name) {
        for (AuraTechnique t : values()) {
            if (t.name().equalsIgnoreCase(name) || t.displayName.equalsIgnoreCase(name)) return t;
        }
        return AURA_PULSE;
    }
}