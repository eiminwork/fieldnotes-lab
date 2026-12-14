package com.eotw.weave.core;

import com.eotw.weave.capability.PillarProvider;
import com.eotw.weave.capability.PlayerAuraProvider;
import net.minecraft.server.level.ServerPlayer;

/**
 * Unified stat system for the player.
 * Primary stats (0-100) are derived from race, pillars, aura rank, and gear.
 * Derived stats are computed from primary stats.
 */
public class PlayerStats {

    // ── Primary Stats (0-100) ───────────────────────────────────────────────
    private int strength;      // Melee damage, carry weight, mining speed
    private int dexterity;     // Attack speed, dodge chance, bow damage
    private int intelligence;  // Spell damage, mana pool, crafting speed
    private int vitality;      // Max HP, healing received, poison resistance
    private int wisdom;        // Mana regen, insight gain, XP gain
    private int luck;          // Rarity roll bonus, drop quantity, minigame ease

    public PlayerStats() {
        this.strength = 5;
        this.dexterity = 5;
        this.intelligence = 5;
        this.vitality = 5;
        this.wisdom = 5;
        this.luck = 5;
    }

    // ── Getters ────────────────────────────────────────────────────────────
    public int getStrength() { return strength; }
    public int getDexterity() { return dexterity; }
    public int getIntelligence() { return intelligence; }
    public int getVitality() { return vitality; }
    public int getWisdom() { return wisdom; }
    public int getLuck() { return luck; }

    public void setStrength(int strength) { this.strength = Math.min(100, Math.max(0, strength)); }
    public void setDexterity(int dexterity) { this.dexterity = Math.min(100, Math.max(0, dexterity)); }
    public void setIntelligence(int intelligence) { this.intelligence = Math.min(100, Math.max(0, intelligence)); }
    public void setVitality(int vitality) { this.vitality = Math.min(100, Math.max(0, vitality)); }
    public void setWisdom(int wisdom) { this.wisdom = Math.min(100, Math.max(0, wisdom)); }
    public void setLuck(int luck) { this.luck = Math.min(100, Math.max(0, luck)); }

    // ── Derived Stats ───────────────────────────────────────────────────────

    /** Max HP = 20 + vitality * 0.5 (range: 20-70) */
    public float getMaxHP() { return 20f + vitality * 0.5f; }

    /** Melee damage multiplier = 1.0 + strength * 0.02 (range: 1.0-3.0) */
    public float getMeleeDamageMultiplier() { return 1f + strength * 0.02f; }

    /** Attack speed multiplier = 1.0 + dexterity * 0.005 (range: 1.0-1.5) */
    public float getAttackSpeedMultiplier() { return 1f + dexterity * 0.005f; }

    /** Crit chance = dexterity * 0.1% (range: 0-10%) */
    public float getCritChance() { return dexterity * 0.1f; }

    /** Dodge chance = dexterity * 0.05% (range: 0-5%) */
    public float getDodgeChance() { return dexterity * 0.05f; }

    /** Mana pool = 100 + intelligence * 2 (range: 100-300) */
    public float getManaPool() { return 100f + intelligence * 2f; }

    /** Mana regen per second = 1 + wisdom * 0.05 (range: 1-6) */
    public float getManaRegenPerSecond() { return 1f + wisdom * 0.05f; }

    /** Spell damage multiplier = 1.0 + intelligence * 0.01 (range: 1.0-2.0) */
    public float getSpellDamageMultiplier() { return 1f + intelligence * 0.01f; }

    /** Insight gain multiplier = 1.0 + wisdom * 0.02 (range: 1.0-3.0) */
    public float getInsightGainMultiplier() { return 1f + wisdom * 0.02f; }

    /** Carry weight in kg = 100 + strength * 5 (range: 100-600) */
    public float getCarryWeight() { return 100f + strength * 5f; }

    /** Mining speed multiplier = 1.0 + strength * 0.01 (range: 1.0-2.0) */
    public float getMiningSpeedMultiplier() { return 1f + strength * 0.01f; }

    /** XP gain multiplier = 1.0 + wisdom * 0.01 (range: 1.0-2.0) */
    public float getXpGainMultiplier() { return 1f + wisdom * 0.01f; }

    /** Rarity roll bonus = luck * 0.5% (range: 0-50%) */
    public float getRarityBonus() { return luck * 0.5f; }

    // ── Static Calculator ──────────────────────────────────────────────────

    /**
     * Compute a player's stats from their race, pillars, aura rank, and gear.
     * This should be called whenever stats need to be recalculated.
     */
    public static PlayerStats calculate(ServerPlayer player) {
        PlayerStats stats = new PlayerStats();

        // 1. Race base stats (TODO: add base stats to Race enum)
        // For now, all races start with balanced stats

        // 2. From Pillars
        player.getCapability(PillarProvider.PILLAR).ifPresent(p -> {
            stats.strength += p.getBody() / 10;       // 100 Body = +10 STR
            stats.intelligence += p.getMind() / 10;    // 100 Mind = +10 INT
            stats.wisdom += p.getSoul() / 10;          // 100 Soul = +10 WIS
        });

        // 3. From Aura Rank
        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(a -> {
            int rankOrdinal = a.getRank().ordinal();
            stats.vitality += rankOrdinal * 2;          // Saint = +12 VIT
            stats.luck += rankOrdinal;                  // Saint = +6 LUCK
        });

        return stats;
    }

    /**
     * Get a formatted tooltip string for all stats.
     */
    public String getFormattedStats() {
        return String.format(
            "STR: %d  DEX: %d  INT: %d\nVIT: %d  WIS: %d  LUK: %d\n\n" +
            "HP: %.0f  Mana: %.0f  Regen: %.1f/s\n" +
            "Melee: +%.0f%%  Spell: +%.0f%%  Speed: +%.0f%%\n" +
            "Crit: %.1f%%  Dodge: %.1f%%  XP: +%.0f%%",
            strength, dexterity, intelligence,
            vitality, wisdom, luck,
            getMaxHP(), getManaPool(), getManaRegenPerSecond(),
            (getMeleeDamageMultiplier() - 1) * 100,
            (getSpellDamageMultiplier() - 1) * 100,
            (getAttackSpeedMultiplier() - 1) * 100,
            getCritChance(), getDodgeChance(),
            (getXpGainMultiplier() - 1) * 100
        );
    }
}