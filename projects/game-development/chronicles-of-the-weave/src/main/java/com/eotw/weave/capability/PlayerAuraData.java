package com.eotw.weave.capability;

import com.eotw.weave.core.AuraMode;   // <-- ADD THIS IMPORT
import com.eotw.weave.core.AuraRank;
import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

public class PlayerAuraData implements INBTSerializable<CompoundTag> {
    private int strain = 0;
    private int currentPool = 100;
    private AuraRank rank = AuraRank.MORTAL;
    private boolean isAwakened = false;
    private AuraMode mode = AuraMode.NONE;   // Already present

    public int getStrain() { return strain; }
    public void addStrain(int amount) {
        this.strain += amount;
        checkRankUp();
    }

    public int getCurrentPool() { return currentPool; }
    public void setCurrentPool(int currentPool) {
        this.currentPool = Math.max(0, Math.min(currentPool, rank.getPoolSize()));
    }

    public AuraRank getRank() { return rank; }
    public boolean isAwakened() { return isAwakened; }
    public void setAwakened(boolean awakened) { this.isAwakened = awakened; }

    private void checkRankUp() {
        if (!isAwakened) return;
        AuraRank nextRank = rank;
        for (AuraRank r : AuraRank.values()) {
            if (this.strain >= r.getStrainNeeded() && r.ordinal() > nextRank.ordinal()) {
                nextRank = r;
            }
        }
        if (nextRank.ordinal() > rank.ordinal() && currentPool >= nextRank.getPoolSize()) {
            this.rank = nextRank;
        }
    }

    public void copyFrom(PlayerAuraData source) {
        this.strain = source.strain;
        this.currentPool = source.currentPool;
        this.rank = source.rank;
        this.isAwakened = source.isAwakened;
        this.mode = source.mode;   // <-- COPY MODE TOO
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putInt("Strain", strain);
        tag.putInt("CurrentPool", currentPool);
        tag.putString("Rank", rank.name());
        tag.putBoolean("IsAwakened", isAwakened);
        tag.putString("Mode", mode.name());   // <-- SAVE MODE
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.strain = nbt.getInt("Strain");
        this.currentPool = nbt.getInt("CurrentPool");
        try {
            this.rank = AuraRank.valueOf(nbt.getString("Rank"));
        } catch (IllegalArgumentException e) {
            this.rank = AuraRank.MORTAL;
        }
        this.isAwakened = nbt.getBoolean("IsAwakened");
        try {
            this.mode = AuraMode.valueOf(nbt.getString("Mode"));   // <-- LOAD MODE
        } catch (IllegalArgumentException e) {
            this.mode = AuraMode.NONE;
        }
    }

    // --- Getter / Setter / Toggle (already present) ---
    public AuraMode getMode() { return mode; }
    public void setMode(AuraMode mode) { this.mode = mode; }
    public void toggleMode() {
        if (mode == AuraMode.NONE || mode == AuraMode.OFFENSE) {
            mode = AuraMode.DEFENSE;
        } else {
            mode = AuraMode.OFFENSE;
        }
    }
}