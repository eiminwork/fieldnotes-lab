package com.eotw.weave.core;

public enum MediumType {
    /** Bare hands — unlocks at AuraRank ADEPT. Penalty applied. */
    NONE(0.70f, 0.50f, 0, false),
    /** Wand — boosts one atom affinity, reduces rhythm difficulty by 1 beat. */
    WAND(1.15f, 1.15f, -1, false),
    /** Grimoire — unlocks composite bonus effects, no difficulty modifier. */
    GRIMOIRE(1.00f, 1.00f, 0, true),
    /** Orb — boosts FIRE/LIGHTNING, balanced medium. */
    ORB(1.05f, 1.10f, 0, false),
    /** Crystal — boosts ICE/LIGHT, precision medium. */
    CRYSTAL(1.05f, 1.10f, 0, false),
    /** Bloodstone — boosts DEATH/LIFE, high-risk medium. */
    BLOODSTONE(1.10f, 1.15f, 0, false),
    /** Tome — boosts KNOWLEDGE/LIGHT, scholarly medium. */
    TOME(1.00f, 1.05f, 0, false);

    /** Damage multiplier for Circle 1–4 */
    private final float lowCircleMultiplier;
    /** Damage multiplier for Circle 5+ */
    private final float highCircleMultiplier;
    /** Delta applied to minigame beat/step count (negative = easier) */
    private final int minigameDifficultyMod;
    /** Whether this medium can boost composite bonus effects */
    private final boolean bootsComposites;

    MediumType(float lowCircleMultiplier, float highCircleMultiplier,
               int minigameDifficultyMod, boolean bootsComposites) {
        this.lowCircleMultiplier = lowCircleMultiplier;
        this.highCircleMultiplier = highCircleMultiplier;
        this.minigameDifficultyMod = minigameDifficultyMod;
        this.bootsComposites = bootsComposites;
    }

    public float getDamageMultiplier(int circleLevel) {
        return circleLevel >= 5 ? highCircleMultiplier : lowCircleMultiplier;
    }

    public int getMinigameDifficultyMod() { return minigameDifficultyMod; }
    public boolean bootsComposites() { return bootsComposites; }
}
