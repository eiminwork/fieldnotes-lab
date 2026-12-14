package com.eotw.weave.capability;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Composite;
import com.eotw.weave.core.Race;
import com.eotw.weave.magic.SpellCaster;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.*;

/**
 * Player atom fluency data with full opposition locking, attraction/repel pairs,
 * race atom caps, and race atom bonuses applied on race selection.
 */
public class PlayerAtomData implements INBTSerializable<CompoundTag> {
    private final Map<Atom, Float> atomFluencies = new HashMap<>();
    private final Set<Atom> sealedAtoms = new HashSet<>();
    private Race chosenRace;
    private ServerPlayer boundPlayer;

    // ── Attraction Pairs: both >30% → reinforce each other by +0.002/hour ──
    private static final List<Atom[]> ATTRACTION_PAIRS = List.of(
            new Atom[]{Atom.FIRE, Atom.BLOOD},
            new Atom[]{Atom.LIFE, Atom.SPIRIT},
            new Atom[]{Atom.SHADOW, Atom.VOID}
    );

    // ── Repel Pairs: both >30% → weaker one decays -0.001/hour ──
    private static final List<Atom[]> REPEL_PAIRS = List.of(
            new Atom[]{Atom.FIRE, Atom.WATER},
            new Atom[]{Atom.LIGHT, Atom.SHADOW},
            new Atom[]{Atom.LIFE, Atom.DEATH},
            new Atom[]{Atom.ORDER, Atom.CHAOS}
    );

    public PlayerAtomData() {
        for (Atom atom : Atom.values()) {
            atomFluencies.put(atom, 0.0f);
        }
    }

    public void bindPlayer(ServerPlayer player) {
        this.boundPlayer = player;
    }

    // ── Race Setup ──────────────────────────────────────────────────────────

    /** Called when a race is chosen — applies starting bonuses and records the race for caps. */
    public void applyRace(Race race) {
        this.chosenRace = race;
        for (Race.AtomBonus bonus : race.getAtomBonuses()) {
            addFluency(bonus.atom(), bonus.bonus());
        }
    }

    public Race getChosenRace() { return chosenRace; }

    // ── Fluency Get/Set ──────────────────────────────────────────────────────

    public float getFluency(Atom atom) {
        return atomFluencies.getOrDefault(atom, 0.0f);
    }

    /** Maximum total fluency across ALL atoms (enforced scarcity). */
    private static final float MAX_TOTAL_FLUENCY = 6.0f;

    public void setFluency(Atom atom, float value) {
        float oldValue = getFluency(atom);
        float clamped = Math.max(0.0f, Math.min(1.0f, value));

        // Apply race atom caps (hard ceiling)
        if (chosenRace != null) {
            for (Race.AtomCap cap : chosenRace.getAtomCaps()) {
                if (cap.atom() == atom && clamped > cap.cap()) {
                    clamped = cap.cap();
                }
            }
        }

        // Opposition lock: if an opposing atom is ≥0.6, block increases to this atom
        if (clamped > oldValue) {
            for (String opposingName : atom.getOpposingAtoms()) {
                Atom opposing = Atom.fromString(opposingName);
                if (opposing != null && getFluency(opposing) >= 0.6f) {
                    return; // Blocked by opposition lock
                }
            }
        }

        // Sealed atom: permanently frozen, cannot increase
        if (sealedAtoms.contains(atom) && clamped > oldValue) {
            return;
        }

        // Total fluency cap: sum across all atoms cannot exceed MAX_TOTAL_FLUENCY
        if (clamped > oldValue) {
            float currentTotal = 0f;
            for (Map.Entry<Atom, Float> entry : atomFluencies.entrySet()) {
                if (entry.getKey() != atom) {
                    currentTotal += entry.getValue();
                } else {
                    currentTotal += clamped;
                }
            }
            if (currentTotal > MAX_TOTAL_FLUENCY) {
                return; // Would exceed total cap
            }
        }

        atomFluencies.put(atom, clamped);

        // When atom crosses 0.6, seal all opposing atoms
        if (clamped >= 0.6f && oldValue < 0.6f) {
            sealOpposingAtoms(atom);
        }

        // Check for composite discovery when at high fluency
        if (clamped >= 0.6f) {
            checkComposites();
        }
    }

    // ── Opposition Locking ─────────────────────────────────────────────────

    private void sealOpposingAtoms(Atom atom) {
        for (String opposingName : atom.getOpposingAtoms()) {
            Atom opposing = Atom.fromString(opposingName);
            if (opposing != null) {
                sealedAtoms.add(opposing);
            }
        }
    }

    public boolean isSealed(Atom atom) {
        return sealedAtoms.contains(atom);
    }

    public Set<Atom> getSealedAtoms() {
        return Collections.unmodifiableSet(sealedAtoms);
    }

    // ── Attraction & Repel Tick (called once per in-game hour) ────────────

    /** Apply attraction pair reinforcement. Call from an hourly tick handler. */
    public void tickAttractionPairs() {
        for (Atom[] pair : ATTRACTION_PAIRS) {
            float a = getFluency(pair[0]);
            float b = getFluency(pair[1]);
            if (a > 0.3f && b > 0.3f) {
                // Reinforce the weaker one
                if (a < b) {
                    atomFluencies.put(pair[0], Math.min(1.0f, a + 0.002f));
                } else {
                    atomFluencies.put(pair[1], Math.min(1.0f, b + 0.002f));
                }
            }
        }
    }

    /** Apply repel pair decay. Call from an hourly tick handler. */
    public void tickRepelPairs() {
        for (Atom[] pair : REPEL_PAIRS) {
            float a = getFluency(pair[0]);
            float b = getFluency(pair[1]);
            if (a > 0.3f && b > 0.3f) {
                // Weaker one decays
                if (a < b) {
                    atomFluencies.put(pair[0], Math.max(0.0f, a - 0.001f));
                } else {
                    atomFluencies.put(pair[1], Math.max(0.0f, b - 0.001f));
                }
            }
        }
    }

    // ── Composite Discovery ──────────────────────────────────────────────

    private void checkComposites() {
        List<Atom> highAtoms = new ArrayList<>();
        for (Map.Entry<Atom, Float> entry : atomFluencies.entrySet()) {
            if (entry.getValue() >= 0.6f) {
                highAtoms.add(entry.getKey());
            }
        }
        Composite discovered = Composite.checkDiscovery(highAtoms);
        if (discovered != null && boundPlayer != null) {
            SpellCaster.tryDiscoverComposite(boundPlayer, discovered);
        }
    }

    // ── Utility ──────────────────────────────────────────────────────────

    public void addFluency(Atom atom, float amount) {
        setFluency(atom, getFluency(atom) + amount);
    }

    public Map<Atom, Float> getAtomFluencies() {
        return atomFluencies;
    }

    /** Returns the atom with the highest fluency, or FIRE if empty. */
    public Atom getDominantAtom() {
        return atomFluencies.entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(Atom.FIRE);
    }

    // ── Copy ─────────────────────────────────────────────────────────────

    public void copyFrom(PlayerAtomData source) {
        this.atomFluencies.clear();
        this.atomFluencies.putAll(source.atomFluencies);
        this.sealedAtoms.clear();
        this.sealedAtoms.addAll(source.sealedAtoms);
        this.chosenRace = source.chosenRace;
    }

    // ── NBT Serialization ─────────────────────────────────────────────────

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        for (Map.Entry<Atom, Float> entry : atomFluencies.entrySet()) {
            tag.putFloat(entry.getKey().name(), entry.getValue());
        }
        // Save sealed atoms
        int i = 0;
        for (Atom sealed : sealedAtoms) {
            tag.putString("Sealed_" + i, sealed.name());
            i++;
        }
        tag.putInt("SealedCount", sealedAtoms.size());
        // Save chosen race
        if (chosenRace != null) {
            tag.putString("ChosenRace", chosenRace.name());
        }
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        for (Atom atom : Atom.values()) {
            if (nbt.contains(atom.name())) {
                atomFluencies.put(atom, nbt.getFloat(atom.name()));
            }
        }
        // Load sealed atoms
        sealedAtoms.clear();
        int sealedCount = nbt.getInt("SealedCount");
        for (int i = 0; i < sealedCount; i++) {
            String key = "Sealed_" + i;
            if (nbt.contains(key)) {
                Atom sealed = Atom.fromString(nbt.getString(key));
                if (sealed != null) sealedAtoms.add(sealed);
            }
        }
        // Load chosen race
        if (nbt.contains("ChosenRace")) {
            try {
                chosenRace = Race.valueOf(nbt.getString("ChosenRace"));
            } catch (IllegalArgumentException ignored) {
                chosenRace = null;
            }
        }
    }
}
