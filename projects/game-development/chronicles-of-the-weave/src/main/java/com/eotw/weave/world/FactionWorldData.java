package com.eotw.weave.world;

import com.eotw.weave.WeaveMod;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.*;

/**
 * Server-wide faction state — tracks all 6 major factions with power levels,
 * and generates/handles procedural minor factions with dynamic power drift.
 * Persists through world saves.
 */
public class FactionWorldData extends SavedData {
    // 6 Major Factions with base power
    private final Map<String, Integer> factionPower = new LinkedHashMap<>();

    // Procedural Minor Factions
    private final List<MinorFaction> minorFactions = new ArrayList<>();
    private final Random random = new Random();

    private static final int MAX_MINOR_FACTIONS = 15;
    private static final String DATA_NAME = WeaveMod.MOD_ID + "_faction_world";

    private record MinorFaction(String name, String goal, String leader, int power, String homeBiome) {}

    public FactionWorldData() {
        // Initialize 6 major factions
        factionPower.put("iron_concord", 50);
        factionPower.put("sylvan_court", 50);
        factionPower.put("karak_thal", 50);
        factionPower.put("sunken_throne", 50);
        factionPower.put("ash_horn", 50);
        factionPower.put("spire_whispers", 50);
    }

    public int getFactionPower(String faction) {
        return factionPower.getOrDefault(faction, 50);
    }

    public void addFactionPower(String faction, int amount) {
        int current = factionPower.getOrDefault(faction, 50);
        factionPower.put(faction, Math.max(0, Math.min(100, current + amount)));
        setDirty();
    }

    public Map<String, Integer> getAllFactionPower() {
        return factionPower;
    }

    /** Generate minor factions for a new world (called once on world init) */
    public void generateMinorFactions(long seed) {
        minorFactions.clear();
        Random rng = new Random(seed);
        int count = 5 + rng.nextInt(MAX_MINOR_FACTIONS - 5);

        String[] prefixes = {"Amber", "Crimson", "Azure", "Verdant", "Obsidian", "Crystal", "Shadow", "Golden", "Iron", "Storm"};
        String[] suffixes = {"Covenant", "Circle", "Order", "Guild", "Clan", "Brotherhood", "Sect", "Alliance", "Council", "Legion"};
        String[] goals = {"seeks ancient knowledge", "hoards treasure", "protects nature", "worships the void", "masters fire", "studies the stars", "guards the dead", "hunts monsters"};
        String[] leaders = {"Elder", "Commander", "Prophet", "Chief", "Magus", "Warden", "Lord", "Lady"};
        String[] names = {"Mira", "Kaelen", "Thorne", "Vex", "Orin", "Selene", "Doran", "Lyra"};
        String[] biomes = {"plains", "forest", "desert", "taiga", "jungle", "swamp", "badlands", "ocean"};

        for (int i = 0; i < count; i++) {
            String name = prefixes[rng.nextInt(prefixes.length)] + " " + suffixes[rng.nextInt(suffixes.length)];
            String goal = goals[rng.nextInt(goals.length)];
            String leader = leaders[rng.nextInt(leaders.length)] + " " + names[rng.nextInt(names.length)];
            int power = 10 + rng.nextInt(80);
            String biome = biomes[rng.nextInt(biomes.length)];
            minorFactions.add(new MinorFaction(name, goal, leader, power, biome));
        }
        setDirty();
    }

    /** Tick power drift — called from world tick every 1000 ticks */
    public void tickPowerDrift() {
        for (Map.Entry<String, Integer> entry : factionPower.entrySet()) {
            int drift = random.nextInt(3) - 1; // -1, 0, or +1
            addFactionPower(entry.getKey(), drift);
        }
        setDirty();
    }

    public List<String> getMinorFactionNames() {
        return minorFactions.stream().map(f -> f.name()).toList();
    }

    public int getMinorFactionCount() { return minorFactions.size(); }

    @Override
    public CompoundTag save(CompoundTag tag) {
        // Save major faction power
        for (Map.Entry<String, Integer> entry : factionPower.entrySet()) {
            tag.putInt("power_" + entry.getKey(), entry.getValue());
        }
        // Save minor factions count
        tag.putInt("MinorCount", minorFactions.size());
        return tag;
    }

    public static FactionWorldData create() { return new FactionWorldData(); }

    public static FactionWorldData load(CompoundTag tag) {
        FactionWorldData data = new FactionWorldData();
        // Load major faction power
        for (String key : tag.getAllKeys()) {
            if (key.startsWith("power_")) {
                String faction = key.substring(6);
                data.factionPower.put(faction, tag.getInt(key));
            }
        }
        return data;
    }

    public static FactionWorldData get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(FactionWorldData::load, FactionWorldData::create, DATA_NAME);
    }
}