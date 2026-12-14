package com.eotw.weave.world;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

/**
 * Dynamic Difficulty — Every 100 real-time days without player death increases difficulty.
 * +5% spawn rate per 10 days, capped at +200%.
 * +1% damage and HP per 10 days.
 * Resets on player death.
 */
public class DynamicDifficulty extends SavedData {
    private static final String DATA_NAME = "weave_dynamic_difficulty";

    private int daysWithoutDeath = 0;
    private float spawnRateMultiplier = 1.0f;
    private float damageMultiplier = 1.0f;
    private float hpMultiplier = 1.0f;

    public int getDaysWithoutDeath() { return daysWithoutDeath; }

    public float getSpawnRateMultiplier() {
        return Math.min(3.0f, 1.0f + daysWithoutDeath * 0.005f); // +0.5% per day, max +200%
    }

    public float getDamageMultiplier() {
        return 1.0f + daysWithoutDeath * 0.001f; // +0.1% per day
    }

    public float getHpMultiplier() {
        return 1.0f + daysWithoutDeath * 0.001f;
    }

    /** Called each Minecraft day (24000 ticks). */
    public void onDayPassed() {
        daysWithoutDeath++;
        setDirty();
    }

    /** Called when a player dies. Resets difficulty progress. */
    public void onPlayerDeath() {
        daysWithoutDeath = 0;
        spawnRateMultiplier = 1.0f;
        damageMultiplier = 1.0f;
        hpMultiplier = 1.0f;
        setDirty();
    }

    // SavedData

    public static DynamicDifficulty get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(DynamicDifficulty::new, DynamicDifficulty::new, DATA_NAME);
    }

    public DynamicDifficulty() {}

    public DynamicDifficulty(net.minecraft.nbt.CompoundTag tag) {
        this.daysWithoutDeath = tag.getInt("DaysWithoutDeath");
    }

    @Override
    public net.minecraft.nbt.CompoundTag save(net.minecraft.nbt.CompoundTag tag) {
        tag.putInt("DaysWithoutDeath", daysWithoutDeath);
        return tag;
    }
}