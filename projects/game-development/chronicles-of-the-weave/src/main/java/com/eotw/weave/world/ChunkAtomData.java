package com.eotw.weave.world;

import com.eotw.weave.core.Atom;
import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

/**
 * Per-chunk atom concentration data (0-100 per atom).
 * Drives weather, biome effects, and spawn composition.
 * Attached to chunks via capability.
 */
public class ChunkAtomData implements INBTSerializable<CompoundTag> {
    private final Map<Atom, Float> concentrations = new HashMap<>();
    private static final Random RANDOM = new Random();

    public ChunkAtomData() {
        // Initialize all atoms at 0
        for (Atom atom : Atom.values()) {
            concentrations.put(atom, 0f);
        }

        // Seed with slight random variation for initial chunk generation
        for (Atom atom : Atom.values()) {
            float base = RANDOM.nextFloat() * 0.15f;
            concentrations.put(atom, base);
        }
    }

    public float getConcentration(Atom atom) {
        return concentrations.getOrDefault(atom, 0f);
    }

    public void setConcentration(Atom atom, float value) {
        concentrations.put(atom, Math.max(0, Math.min(100, value)));
    }

    public void addConcentration(Atom atom, float amount) {
        float current = getConcentration(atom);
        setConcentration(atom, current + amount);
    }

    /** Get the dominant atom in this chunk (highest concentration). Returns null if all < 0.1 */
    public Atom getDominantAtom() {
        return concentrations.entrySet().stream()
            .max(Map.Entry.comparingByValue())
            .filter(e -> e.getValue() > 0.1f)
            .map(Map.Entry::getKey)
            .orElse(null);
    }

    /** Drift toward biome baseline over time (called from tick) */
    public void driftTowardBaseline(Atom biomeAtom, float baseline) {
        float current = getConcentration(biomeAtom);
        if (current < baseline) {
            addConcentration(biomeAtom, 0.001f);
        } else if (current > baseline + 10) {
            addConcentration(biomeAtom, -0.001f);
        }
    }

    public Map<Atom, Float> getAllConcentrations() {
        return concentrations;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        for (Map.Entry<Atom, Float> entry : concentrations.entrySet()) {
            tag.putFloat(entry.getKey().name(), entry.getValue());
        }
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        concentrations.clear();
        for (Atom atom : Atom.values()) {
            if (nbt.contains(atom.name())) {
                concentrations.put(atom, nbt.getFloat(atom.name()));
            } else {
                concentrations.put(atom, 0f);
            }
        }
    }
}