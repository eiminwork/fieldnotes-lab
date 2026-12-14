package com.eotw.weave.core;

public enum AuraRank {
    MORTAL("Mortal", 0, 100, 1.0f, 0.0f, 0.0f),
    IRON("Iron", 5000, 150, 1.5f, 0.10f, 0.10f),
    BRONZE("Bronze", 15000, 220, 2.2f, 0.22f, 0.18f),
    SILVER("Silver", 35000, 310, 3.0f, 0.35f, 0.28f),
    GOLD("Gold", 75000, 450, 4.5f, 0.55f, 0.40f),
    DIAMOND("Diamond", 150000, 650, 6.5f, 0.80f, 0.55f),
    SAINT("Saint", 300000, 1000, 10.0f, 1.20f, 0.75f);

    private final String displayName;
    private final int strainNeeded;
    private final int poolSize;
    private final float regenPerSec;
    private final float offenseBonus;
    private final float defenseReduction;

    AuraRank(String displayName, int strainNeeded, int poolSize, float regenPerSec, float offenseBonus, float defenseReduction) {
        this.displayName = displayName;
        this.strainNeeded = strainNeeded;
        this.poolSize = poolSize;
        this.regenPerSec = regenPerSec;
        this.offenseBonus = offenseBonus;
        this.defenseReduction = defenseReduction;
    }

    public String getDisplayName() { return displayName; }
    public int getStrainNeeded() { return strainNeeded; }
    public int getPoolSize() { return poolSize; }
    public float getRegenPerSec() { return regenPerSec; }
    public float getOffenseBonus() { return offenseBonus; }
    public float getDefenseReduction() { return defenseReduction; }
}
