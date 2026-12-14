package com.eotw.weave.core;

import net.minecraft.nbt.CompoundTag;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

public class SpellDNA {
    private final Map<Atom, Float> atoms = new HashMap<>();
    private String form;
    private String behavior;
    private int circle;
    private int usageXP;
    private final Set<Integer> evolutionMilestonesOffered = new HashSet<>();
    private int evolutionCount = 0;
    private int driftEvents = 0;

    public SpellDNA() {
        this.form = "Projectile";
        this.behavior = "Direct";
        this.circle = 1;
        this.usageXP = 0;
    }

    public String getForm() { return form; }
    public void setForm(String form) { this.form = form; }

    public String getBehavior() { return behavior; }
    public void setBehavior(String behavior) { this.behavior = behavior; }

    public int getCircle() { return circle; }
    public void setCircle(int circle) { this.circle = circle; }

    public int getUsageXP() { return usageXP; }
    public void addUsageXP(int amount) { this.usageXP += amount; }

    public float getAtomFluency(Atom atom) { return atoms.getOrDefault(atom, 0.0f); }
    public void setAtomFluency(Atom atom, float value) { atoms.put(atom, value); }
    public Map<Atom, Float> getAtoms() { return atoms; }

    // ── Evolution Milestones ─────────────────────────────────────────────

    public static final int[] EVOLUTION_MILESTONES = {100, 500, 1500};

    /** Check if a milestone has been offered to the player (prevents spam). */
    public boolean hasMilestoneBeenOfferered(int milestone) {
        return evolutionMilestonesOffered.contains(milestone);
    }

    /** Mark a milestone as offered. */
    public void markMilestoneOfferered(int milestone) {
        evolutionMilestonesOffered.add(milestone);
    }

    /** Number of evolutions this spell has undergone. */
    public int getEvolutionCount() { return evolutionCount; }

    /** Called when player chooses Amplify or Transform. */
    public void evolve() { evolutionCount++; }

    // ── Spell Drift ──────────────────────────────────────────────────────

    /** Number of drift events that have occurred (biome-based mutation). */
    public int getDriftEvents() { return driftEvents; }

    /** Apply a drift event — shift atom fluency toward a biome's atoms. */
    public void applyDrift(Atom driftToward, Atom driftAway, float amount) {
        if (!atoms.containsKey(driftToward)) {
            atoms.put(driftToward, 0.0f);
        }
        setAtomFluency(driftToward, getAtomFluency(driftToward) + amount);
        if (driftAway != null && atoms.containsKey(driftAway)) {
            setAtomFluency(driftAway, getAtomFluency(driftAway) - amount);
        }
        driftEvents++;
    }

    // ── Dominant Atom ────────────────────────────────────────────────────

    /** Returns the atom with the highest fluency in this spell. */
    public Atom getDominantAtom() {
        return atoms.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(Atom.FIRE);
    }

    // ── NBT Serialization ────────────────────────────────────────────────

    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putString("Form", form);
        tag.putString("Behavior", behavior);
        tag.putInt("Circle", circle);
        tag.putInt("UsageXP", usageXP);
        tag.putInt("EvolutionCount", evolutionCount);
        tag.putInt("DriftEvents", driftEvents);

        // Save offered milestones
        int[] milestones = evolutionMilestonesOffered.stream().mapToInt(Integer::intValue).toArray();
        tag.putIntArray("EvolutionMilestones", milestones);

        CompoundTag atomsTag = new CompoundTag();
        for (Map.Entry<Atom, Float> entry : atoms.entrySet()) {
            atomsTag.putFloat(entry.getKey().name(), entry.getValue());
        }
        tag.put("Atoms", atomsTag);
        return tag;
    }

    public static SpellDNA deserializeNBT(CompoundTag tag) {
        SpellDNA dna = new SpellDNA();
        dna.setForm(tag.getString("Form"));
        dna.setBehavior(tag.getString("Behavior"));
        dna.setCircle(tag.getInt("Circle"));
        dna.usageXP = tag.getInt("UsageXP");
        dna.evolutionCount = tag.getInt("EvolutionCount");
        dna.driftEvents = tag.getInt("DriftEvents");

        // Load offered milestones
        dna.evolutionMilestonesOffered.clear();
        if (tag.contains("EvolutionMilestones")) {
            for (int m : tag.getIntArray("EvolutionMilestones")) {
                dna.evolutionMilestonesOffered.add(m);
            }
        }

        if (tag.contains("Atoms")) {
            CompoundTag atomsTag = tag.getCompound("Atoms");
            for (String key : atomsTag.getAllKeys()) {
                Atom atom = Atom.fromString(key);
                if (atom != null) {
                    dna.setAtomFluency(atom, atomsTag.getFloat(key));
                }
            }
        }
        return dna;
    }

    // Add to SpellDNA.java

    public String toJson() {
        return serializeNBT().toString();
    }

    public static SpellDNA fromJson(String json) {
        try {
            CompoundTag tag = net.minecraft.nbt.TagParser.parseTag(json);
            return deserializeNBT(tag);
        } catch (Exception e) {
            return new SpellDNA();
        }
    }
}
