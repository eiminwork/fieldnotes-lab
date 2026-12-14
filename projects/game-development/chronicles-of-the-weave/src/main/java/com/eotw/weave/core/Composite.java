package com.eotw.weave.core;

import java.util.Arrays;
import java.util.List;

public enum Composite {
    EMBERWIND("Emberwind", Atom.FIRE, Atom.AIR, 1.2f, "Projectiles leave fire trail"),
    SANGUINE_FLAME("Sanguine Flame", Atom.FIRE, Atom.BLOOD, 1.3f, "Lifesteal 15% of damage dealt"),
    GLACIAL_TIDE("Glacial Tide", Atom.WATER, Atom.ICE, 1.2f, "Applies Slowness IV for 3s"),
    GEODE("Geode", Atom.EARTH, Atom.CRYSTAL, 1.15f, "Splits into 3 shards on impact"),
    SOLAR_WRATH("Solar Wrath", Atom.LIGHT, Atom.RADIANT, 1.4f, "Blindness debuff + bonus vs undead"),
    UMBRAL_ABYSS("Umbral Abyss", Atom.SHADOW, Atom.VOID, 1.35f, "Applies Wither II + teleports caster backwards"),
    PLAGUE("Plague", Atom.DEATH, Atom.POISON, 1.3f, "Spreads to nearby enemies (chain 3)"),
    CHRONO_SHIFT("Chrono-Shift", Atom.TIME, Atom.SPACE, 1.5f, "10% chance to reset all cooldowns on cast"),
    STORMWEAVE("Stormweave", Atom.THUNDER, Atom.AIR, 1.25f, "Chains to 5 enemies"),
    SOUL_BLOOM("Soul Bloom", Atom.LIFE, Atom.SPIRIT, 1.0f, "Heals allies in 10-block radius for 20% of damage"),
    CRIMSON_SURGE("Crimson Surge", Atom.BLOOD, Atom.CHAOS, 1.4f, "Each cast has 5% chance to double-cast free"),
    PSIONIC_RIFT("Psionic Rift", Atom.MIND, Atom.VOID, 1.45f, "Silences enemies for 4s"),
    IRONCLAD("Ironclad", Atom.METAL, Atom.EARTH, 1.1f, "Grants caster 20% damage reduction for 5s"),
    WILDFIRE("Wildfire", Atom.FIRE, Atom.CHAOS, 1.35f, "Ignores 30% of fire resistance"),
    PERMAFROST("Permafrost", Atom.ICE, Atom.CRYSTAL, 1.25f, "Freezes ground under enemy (slow zone)"),
    VEILWALK("Veilwalk", Atom.SHADOW, Atom.BLOOD, 1.3f, "Caster becomes invisible for 3s after cast"); // Hidden composite

    private final String displayName;
    private final List<Atom> requiredAtoms;
    private final float damageMultiplier;
    private final String bonusEffect;

    Composite(String displayName, Atom atom1, Atom atom2, float damageMultiplier, String bonusEffect) {
        this.displayName = displayName;
        this.requiredAtoms = Arrays.asList(atom1, atom2);
        this.damageMultiplier = damageMultiplier;
        this.bonusEffect = bonusEffect;
    }

    public String getDisplayName() { return displayName; }
    public List<Atom> getRequiredAtoms() { return requiredAtoms; }
    public float getDamageMultiplier() { return damageMultiplier; }
    public String getBonusEffect() { return bonusEffect; }

    public static Composite checkDiscovery(List<Atom> highAtoms) {
        for (Composite composite : values()) {
            if (highAtoms.containsAll(composite.requiredAtoms)) {
                return composite;
            }
        }
        return null;
    }
}
