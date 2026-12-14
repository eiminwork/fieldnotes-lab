package com.eotw.weave.core;

import java.util.Map;

public enum SpellBehavior {
    // Free behaviors
    DIRECT("Direct", 1.0f, 1.0f, Map.of(), false),
    LINGER("Linger", 0.7f, 1.3f, Map.of(), false),

    // Kill-unlock behaviors
    HOMING("Homing", 0.9f, 1.2f, Map.of(Atom.AIR, 0.2f, Atom.SPIRIT, 0.2f), false),
    BOUNCE("Bounce", 0.8f, 1.2f, Map.of(Atom.METAL, 0.2f), false),
    SPLIT("Split", 0.6f, 1.5f, Map.of(Atom.CHAOS, 0.2f), false),

    // Tome behaviors (17)
    PIERCE("Pierce", 0.8f, 1.3f, Map.of(), true),
    BOOMERANG("Boomerang", 0.9f, 1.1f, Map.of(Atom.AIR, 0.3f), true),
    DELAY("Delay", 1.2f, 1.4f, Map.of(Atom.TIME, 0.3f), true),
    PERSIST("Persist", 0.7f, 0.8f, Map.of(Atom.ORDER, 0.4f), true),
    ABSORB("Absorb", 0.9f, 1.3f, Map.of(Atom.BLOOD, 0.4f), true),
    PHASE("Phase", 0.8f, 1.4f, Map.of(Atom.SPACE, 0.5f), true),
    VORTEX("Vortex", 0.7f, 1.3f, Map.of(Atom.VOID, 0.5f), true),
    MARK("Mark", 0.6f, 1.5f, Map.of(Atom.MIND, 0.5f), true),
    VOLATILE("Volatile", 1.5f, 1.3f, Map.of(Atom.FIRE, 0.6f), true),
    RECURSE("Recurse", 0.5f, 2.0f, Map.of(Atom.CHAOS, 0.5f), true),
    MIRROR("Mirror", 0.5f, 2.5f, Map.of(Atom.WATER, 0.6f), true),
    SWARM("Swarm", 0.3f, 1.8f, Map.of(Atom.POISON, 0.5f), true),
    ECHO("Echo", 0.4f, 2.0f, Map.of(Atom.SPACE, 0.6f), true),
    SOULBOUND("Soulbound", 1.0f, 0.5f, Map.of(Atom.SPIRIT, 0.7f), true),
    CONDUIT("Conduit", 0.7f, 2.0f, Map.of(Atom.THUNDER, 0.7f), true),
    PARADOX("Paradox", 0.5f, 3.0f, Map.of(Atom.TIME, 0.8f), true),
    OMEGA("Omega", 0f, 999f, Map.of(), true);

    private final String displayName;
    private final float damageMultiplier;
    private final float manaMultiplier;
    private final Map<Atom, Float> atomRequirements;
    private final boolean requiresTome;

    SpellBehavior(String displayName, float damageMultiplier, float manaMultiplier,
                  Map<Atom, Float> atomRequirements, boolean requiresTome) {
        this.displayName = displayName;
        this.damageMultiplier = damageMultiplier;
        this.manaMultiplier = manaMultiplier;
        this.atomRequirements = atomRequirements;
        this.requiresTome = requiresTome;
    }

    public String getDisplayName() { return displayName; }
    public float getDamageMultiplier() { return damageMultiplier; }
    public float getManaMultiplier() { return manaMultiplier; }
    public Map<Atom, Float> getAtomRequirements() { return atomRequirements; }
    public boolean isRequiresTome() { return requiresTome; }

    public static SpellBehavior fromString(String name) {
        for (SpellBehavior behavior : values()) {
            if (behavior.name().equalsIgnoreCase(name) || behavior.displayName.equalsIgnoreCase(name)) {
                return behavior;
            }
        }
        return DIRECT;
    }
}