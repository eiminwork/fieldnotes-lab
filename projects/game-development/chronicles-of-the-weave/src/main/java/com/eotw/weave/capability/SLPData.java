package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

/**
 * Soul Legacy Points (SLP) — Account-bound currency that survives reincarnation.
 * Earned through achievements, spent on reincarnation, ascension, and permanent upgrades.
 */
public class SLPData implements INBTSerializable<CompoundTag> {
    private int totalEarned = 0;
    private int currentBalance = 0;

    public int getTotalEarned() { return totalEarned; }
    public int getBalance() { return currentBalance; }

    public void addSlp(int amount) {
        if (amount > 0) {
            totalEarned += amount;
        }
        currentBalance = Math.max(0, currentBalance + amount);
    }

    public boolean spendSlp(int amount) {
        if (currentBalance >= amount) {
            currentBalance -= amount;
            return true;
        }
        return false;
    }

    public void setBalance(int balance) {
        this.currentBalance = Math.max(0, balance);
    }

    /** Called on reincarnation: keep 10% as Legacy Potential */
    public void onReincarnation() {
        int legacy = currentBalance / 10;
        totalEarned = 0;
        currentBalance = legacy;
    }

    /** Legacy bonus: +1% global bonus per 100 legacy points */
    public float getLegacyBonus() {
        return currentBalance / 100.0f * 0.01f;
    }

    public void copyFrom(SLPData source) {
        this.totalEarned = source.totalEarned;
        this.currentBalance = source.currentBalance;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putInt("TotalEarned", totalEarned);
        tag.putInt("Balance", currentBalance);
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.totalEarned = nbt.getInt("TotalEarned");
        this.currentBalance = nbt.getInt("Balance");
    }
}