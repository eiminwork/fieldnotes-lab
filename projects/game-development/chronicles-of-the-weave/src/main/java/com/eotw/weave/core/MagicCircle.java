package com.eotw.weave.core;

public enum MagicCircle {
    ONE(1, 1.0f, 1.0f, 0.35f, MinigameType.RHYTHM, 3),
    TWO(2, 1.6f, 1.1f, 0.45f, MinigameType.PATTERN, 4),
    THREE(3, 2.5f, 1.2f, 0.52f, MinigameType.ROUTING, 5),
    FOUR(4, 4.0f, 1.4f, 0.60f, MinigameType.RHYTHM, 6),
    FIVE(5, 6.5f, 1.6f, 0.68f, MinigameType.PATTERN, 7),
    SIX(6, 10.0f, 2.0f, 0.78f, MinigameType.ROUTING, 9),
    SEVEN(7, 18.0f, 3.0f, 0.88f, MinigameType.ROUTING, 12);

    private final int level;
    private final float damageMultiplier;
    private final float manaMultiplier;
    private final float fluencyRequired;
    private final MinigameType minigameType;
    private final int minigameDifficulty;

    MagicCircle(int level, float damageMultiplier, float manaMultiplier, float fluencyRequired,
                MinigameType minigameType, int minigameDifficulty) {
        this.level = level;
        this.damageMultiplier = damageMultiplier;
        this.manaMultiplier = manaMultiplier;
        this.fluencyRequired = fluencyRequired;
        this.minigameType = minigameType;
        this.minigameDifficulty = minigameDifficulty;
    }

    public int getLevel() { return level; }
    public float getDamageMultiplier() { return damageMultiplier; }
    public float getManaMultiplier() { return manaMultiplier; }
    public float getFluencyRequired() { return fluencyRequired; }
    public MinigameType getMinigameType() { return minigameType; }
    public int getMinigameDifficulty() { return minigameDifficulty; }

    public static MagicCircle fromLevel(int level) {
        for (MagicCircle circle : values()) {
            if (circle.level == level) {
                return circle;
            }
        }
        return ONE;
    }
}
