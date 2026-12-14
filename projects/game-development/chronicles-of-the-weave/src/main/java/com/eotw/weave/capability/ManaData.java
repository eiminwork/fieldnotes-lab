package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

/**
 * Mana pool for spellcasting resource management.
 * Regeneration pauses for 3 seconds after casting.
 * Max pool and regen rate are derived from PlayerStats.
 */
public class ManaData implements INBTSerializable<CompoundTag> {
    private float currentMana = 100;
    private float maxMana = 100;
    private float regenPerSecond = 1;
    private long lastCastTime = 0;

    public float getCurrentMana() { return currentMana; }
    public float getMaxMana() { return maxMana; }
    public float getRegenPerSecond() { return regenPerSecond; }

    public void setMaxMana(float maxMana) { 
        this.maxMana = Math.max(10, maxMana);
        this.currentMana = Math.min(this.currentMana, this.maxMana);
    }
    
    public void setRegenPerSecond(float regen) { 
        this.regenPerSecond = Math.max(0, regen); 
    }

    /**
     * Check if there's enough mana for a spell.
     */
    public boolean canCast(float manaCost) {
        return currentMana >= manaCost;
    }

    /**
     * Consume mana for a spell cast.
     */
    public void onCast(float manaCost) {
        this.currentMana = Math.max(0, this.currentMana - manaCost);
        this.lastCastTime = System.currentTimeMillis();
    }

    /** Alias for onCast — consume a specific amount of mana. */
    public void consumeMana(int amount) {
        this.currentMana = Math.max(0, this.currentMana - amount);
        this.lastCastTime = System.currentTimeMillis();
    }

    /**
     * Add mana (from potions, events, etc.).
     */
    public void addMana(float amount) {
        this.currentMana = Math.min(maxMana, this.currentMana + amount);
    }

    /**
     * Tick regen — called every tick (20 times/sec).
     * No regen for 3 seconds after casting.
     */
    public void tickRegen() {
        if (System.currentTimeMillis() - lastCastTime < 3000) return;
        this.currentMana = Math.min(maxMana, this.currentMana + regenPerSecond / 20f);
    }

    public void setCurrentMana(float mana) {
        this.currentMana = Math.max(0, Math.min(maxMana, mana));
    }

    public void copyFrom(ManaData source) {
        this.currentMana = source.currentMana;
        this.maxMana = source.maxMana;
        this.regenPerSecond = source.regenPerSecond;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putFloat("CurrentMana", currentMana);
        tag.putFloat("MaxMana", maxMana);
        tag.putFloat("RegenPerSecond", regenPerSecond);
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.currentMana = nbt.getFloat("CurrentMana");
        this.maxMana = nbt.getFloat("MaxMana");
        this.regenPerSecond = nbt.getFloat("RegenPerSecond");
    }
}