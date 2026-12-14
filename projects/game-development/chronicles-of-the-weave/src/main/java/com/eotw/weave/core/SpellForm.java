package com.eotw.weave.core;

import java.util.Map;

public enum SpellForm {
    // ── Damage Forms (7) ──
    PROJECTILE("Projectile", 1.0f, 10, 1, Map.of(), false),
    BEAM("Beam", 1.3f, 14, 2, Map.of(), false),
    BURST("Burst", 0.8f, 16, 2, Map.of(), false),
    ZONE("Zone", 0.4f, 18, 3, Map.of(), false),
    AURA("Aura", 0.3f, 20, 3, Map.of(), false),
    SUMMON("Summon", 0.5f, 22, 4, Map.of(Atom.LIFE, 0.5f, Atom.DEATH, 0.5f, Atom.SHADOW, 0.5f), false),
    MORPH("Morph", 0.6f, 15, 4, Map.of(Atom.BODY, 0.5f), false),

    // ── Utility Forms (23) ──
    LIGHT("Light", 0f, 5, 1, Map.of(Atom.LIGHT, 0.3f), false),
    HEAL("Heal", 0f, 20, 2, Map.of(Atom.LIFE, 0.4f), false),
    SHIELD("Shield", 0f, 15, 2, Map.of(Atom.EARTH, 0.4f, Atom.METAL, 0.4f, Atom.LIGHT, 0.4f, Atom.CRYSTAL, 0.4f, Atom.ICE, 0.4f), false),
    BOND("Bond", 0f, 25, 3, Map.of(Atom.SPIRIT, 0.5f), false),
    MEND("Mend", 0f, 10, 3, Map.of(Atom.ORDER, 0.4f), false),
    TELEKINESIS("Telekinesis", 0f, 15, 3, Map.of(Atom.SPACE, 0.5f), false),
    CLEANSE("Cleanse", 0f, 20, 3, Map.of(Atom.RADIANT, 0.4f, Atom.LIFE, 0.4f), false),
    SENSE("Sense", 0f, 12, 4, Map.of(Atom.MIND, 0.5f), false),

    // ── Tome Forms (15) ──
    WALL("Wall", 0f, 25, 4, Map.of(Atom.EARTH, 0.4f, Atom.ICE, 0.4f, Atom.CRYSTAL, 0.4f), true),
    TELEPORT("Teleport", 0f, 30, 4, Map.of(Atom.SPACE, 0.6f), true),
    CHAIN("Chain", 1.0f, 22, 4, Map.of(Atom.THUNDER, 0.4f), true),
    MINE("Mine", 0.8f, 15, 3, Map.of(), true),
    RING("Ring", 0.9f, 18, 3, Map.of(), true),
    PILLAR("Pillar", 1.2f, 28, 4, Map.of(Atom.EARTH, 0.5f), true),
    ORBIT("Orbit", 0.7f, 20, 4, Map.of(), true),
    TORNADO("Tornado", 1.1f, 25, 5, Map.of(Atom.AIR, 0.6f), true),
    CLONE("Clone", 0f, 35, 5, Map.of(Atom.SHADOW, 0.6f, Atom.SPACE, 0.6f), true),
    WARP("Warp", 0f, 40, 5, Map.of(Atom.SPACE, 0.7f), true),
    TRANSMUTE("Transmute", 0f, 30, 5, Map.of(Atom.METAL, 0.5f, Atom.ORDER, 0.4f), true),
    POCKET("Pocket", 0f, 40, 6, Map.of(Atom.SPACE, 0.8f, Atom.VOID, 0.6f), true),
    TIME_STOP("Time Stop", 0f, 50, 6, Map.of(Atom.TIME, 0.7f), true),
    GRAVITY_WELL("Gravity Well", 1.3f, 45, 6, Map.of(Atom.VOID, 0.7f), true),
    RESURRECT("Resurrect", 0f, 999, 7, Map.of(Atom.LIFE, 0.8f, Atom.SPIRIT, 0.6f), true);

    private final String displayName;
    private final float damageMultiplier;
    private final int baseMana;
    private final int unlockCircle;
    private final Map<Atom, Float> atomRequirements;
    private final boolean requiresTome;

    SpellForm(String displayName, float damageMultiplier, int baseMana, int unlockCircle,
              Map<Atom, Float> atomRequirements, boolean requiresTome) {
        this.displayName = displayName;
        this.damageMultiplier = damageMultiplier;
        this.baseMana = baseMana;
        this.unlockCircle = unlockCircle;
        this.atomRequirements = atomRequirements;
        this.requiresTome = requiresTome;
    }

    public String getDisplayName() { return displayName; }
    public float getDamageMultiplier() { return damageMultiplier; }
    public int getBaseMana() { return baseMana; }
    public int getUnlockCircle() { return unlockCircle; }
    public Map<Atom, Float> getAtomRequirements() { return atomRequirements; }
    public boolean isRequiresTome() { return requiresTome; }

    /** Returns true if this form deals damage */
    public boolean isDamageForm() {
        return damageMultiplier > 0;
    }

    /** Returns true if this form is a utility/support form */
    public boolean isUtilityForm() {
        return damageMultiplier == 0;
    }

    public static SpellForm fromString(String name) {
        for (SpellForm form : values()) {
            if (form.name().equalsIgnoreCase(name) || form.displayName.equalsIgnoreCase(name)) {
                return form;
            }
        }
        return PROJECTILE;
    }
}