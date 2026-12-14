package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.HashMap;
import java.util.Map;

/**
 * Per-player faction reputation data.
 * Tracks reputation with all 6 major factions and any discovered minor factions.
 */
public class FactionData implements INBTSerializable<CompoundTag> {
    private final Map<String, Integer> reputation = new HashMap<>();
    private String activeFaction = "";

    // 6 Major Factions
    public static final String IRON_CONCORD = "iron_concord";
    public static final String SYLVAN_COURT = "sylvan_court";
    public static final String KARAK_THAL = "karak_thal";
    public static final String SUNKEN_THRONE = "sunken_throne";
    public static final String ASH_HORN = "ash_horn";
    public static final String SPIRE_WHISPERS = "spire_whispers";

    public FactionData() {
        // Initialize all factions at 0 reputation
        reputation.put(IRON_CONCORD, 0);
        reputation.put(SYLVAN_COURT, 0);
        reputation.put(KARAK_THAL, 0);
        reputation.put(SUNKEN_THRONE, 0);
        reputation.put(ASH_HORN, 0);
        reputation.put(SPIRE_WHISPERS, 0);
    }

    public int getReputation(String faction) {
        return reputation.getOrDefault(faction, 0);
    }

    /** Add reputation. Positive = gains, negative = losses. Clamped to valid range. */
    public void addReputation(String faction, int amount) {
        int current = reputation.getOrDefault(faction, 0);
        int updated = Math.max(-100, Math.min(10000, current + amount));
        reputation.put(faction, updated);
    }

    public String getReputationTier(String faction) {
        int rep = getReputation(faction);
        if (rep >= 10000) return "Exalted";
        if (rep >= 2000) return "Honoured";
        if (rep >= 500) return "Friendly";
        if (rep >= 100) return "Known";
        if (rep >= 0) return "Stranger";
        return "Hostile";
    }

    public float getDiscount(String faction) {
        int rep = getReputation(faction);
        if (rep >= 10000) return 0.30f; // 30% off
        if (rep >= 2000) return 0.20f;
        if (rep >= 500) return 0.10f;
        if (rep >= 100) return 0.05f;
        return 0f;
    }

    public String getActiveFaction() { return activeFaction; }
    public void setActiveFaction(String faction) { this.activeFaction = faction; }

    public Map<String, Integer> getAllReputation() { return reputation; }

    public void copyFrom(FactionData source) {
        this.reputation.clear();
        this.reputation.putAll(source.reputation);
        this.activeFaction = source.activeFaction;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        for (Map.Entry<String, Integer> entry : reputation.entrySet()) {
            tag.putInt(entry.getKey(), entry.getValue());
        }
        tag.putString("ActiveFaction", activeFaction);
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        reputation.clear();
        for (String key : nbt.getAllKeys()) {
            if (!key.equals("ActiveFaction")) {
                reputation.put(key, nbt.getInt(key));
            }
        }
        activeFaction = nbt.getString("ActiveFaction");
    }
}