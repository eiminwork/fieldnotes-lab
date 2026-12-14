package com.eotw.weave.capability;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Composite;
import com.eotw.weave.core.SpellDNA;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Grimoire data capability for managing discovered composites and known spells.
 * Now includes methods for managing atom slots in spells.
 */
public class GrimoireData implements INBTSerializable<CompoundTag> {
    private final Set<Composite> discoveredComposites = new HashSet<>();
    private final List<SpellDNA> knownSpells = new ArrayList<>();
    private int insight = 0;
    private SpellDNA selectedSpell = null;

    // ── Composites ────────────────────────────────────────────────────────────
    public boolean discoverComposite(Composite composite) {
        return discoveredComposites.add(composite);
    }

    public boolean hasComposite(Composite composite) {
        return discoveredComposites.contains(composite);
    }

    public Set<Composite> getDiscoveredComposites() {
        return discoveredComposites;
    }

    public List<String> getDiscoveredCompositeNames() {
        List<String> names = new ArrayList<>();
        for (Composite comp : discoveredComposites) {
            names.add(comp.getDisplayName());
        }
        return names;
    }

    // ── Insight ──────────────────────────────────────────────────────────────
    public int getInsight() { return insight; }
    public void addInsight(int amount) { this.insight += amount; }

    // ── Known Spells ─────────────────────────────────────────────────────────
    public List<SpellDNA> getKnownSpells() {
        return knownSpells;
    }

    public void addSpell(SpellDNA spell) {
        // Avoid duplicates (by exact NBT match – simple check)
        for (SpellDNA s : knownSpells) {
            if (s.serializeNBT().equals(spell.serializeNBT())) return;
        }
        knownSpells.add(spell);
        if (selectedSpell == null) selectedSpell = spell;
    }

    public void removeSpell(SpellDNA spell) {
        knownSpells.remove(spell);
        if (selectedSpell == spell) {
            selectedSpell = knownSpells.isEmpty() ? null : knownSpells.get(0);
        }
    }

    // ── Selected Spell Management ───────────────────────────────────────────
    public SpellDNA getSelectedSpell() {
        return selectedSpell != null ? selectedSpell : new SpellDNA();
    }

    public void setSelectedSpell(SpellDNA spell) {
        // Ensure the spell is in the known list
        if (spell != null && knownSpells.contains(spell)) {
            this.selectedSpell = spell;
        } else {
            this.selectedSpell = null;
        }
    }

    public void updateSpell(SpellDNA updatedSpell) {
        // Replace the existing spell with the updated version
        for (int i = 0; i < knownSpells.size(); i++) {
            SpellDNA s = knownSpells.get(i);
            if (s.serializeNBT().equals(updatedSpell.serializeNBT())) {
                knownSpells.set(i, updatedSpell);
                if (selectedSpell == s) selectedSpell = updatedSpell;
                break;
            }
        }
    }

    // ── Atom Slot Management ─────────────────────────────────────────────────
    /**
     * Adds an atom to the selected spell with the specified fluency.
     * 
     * @param atom The atom to add
     * @param fluency The fluency value for the atom
     * @return true if the atom was successfully added, false otherwise
     */
    public boolean addAtomToSelectedSpell(Atom atom, float fluency) {
        if (selectedSpell == null) return false;
        
        // Check if the atom already exists in the spell
        SpellDNA currentSpell = getSelectedSpell();
        if (currentSpell.getAtoms().containsKey(atom)) {
            // Atom already exists, update fluency
            currentSpell.setAtomFluency(atom, currentSpell.getAtomFluency(atom) + fluency);
            return true;
        } else {
            // Atom doesn't exist, add it
            currentSpell.setAtomFluency(atom, fluency);
            return true;
        }
    }

    /**
     * Removes an atom from the selected spell.
     * 
     * @param atom The atom to remove
     * @return true if the atom was successfully removed, false otherwise
     */
    public boolean removeAtomFromSelectedSpell(Atom atom) {
        if (selectedSpell == null) return false;
        
        // Check if the atom exists in the spell
        SpellDNA currentSpell = getSelectedSpell();
        if (currentSpell.getAtoms().containsKey(atom)) {
            // Atom exists, remove it
            currentSpell.setAtomFluency(atom, 0.0f);
            // Remove the atom from the map to clean it up
            currentSpell.getAtoms().remove(atom);
            return true;
        } else {
            // Atom doesn't exist
            return false;
        }
    }

    // ── Copy ──────────────────────────────────────────────────────────────────
    public void copyFrom(GrimoireData source) {
        this.discoveredComposites.clear();
        this.discoveredComposites.addAll(source.discoveredComposites);
        this.knownSpells.clear();
        this.knownSpells.addAll(source.knownSpells);
        this.insight = source.insight;
        this.selectedSpell = source.selectedSpell;
    }

    // ── NBT ──────────────────────────────────────────────────────────────────
    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();

        // Composites
        ListTag compositeList = new ListTag();
        for (Composite comp : discoveredComposites) {
            compositeList.add(StringTag.valueOf(comp.name()));
        }
        tag.put("Composites", compositeList);

        // Insight
        tag.putInt("Insight", insight);

        // Known Spells
        ListTag spellList = new ListTag();
        for (SpellDNA dna : knownSpells) {
            spellList.add(dna.serializeNBT());
        }
        tag.put("KnownSpells", spellList);

        // Selected Spell (store index)
        if (selectedSpell != null) {
            int idx = knownSpells.indexOf(selectedSpell);
            tag.putInt("SelectedSpellIndex", idx);
        } else {
            tag.putInt("SelectedSpellIndex", -1);
        }

        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        // Composites
        discoveredComposites.clear();
        ListTag compositeList = nbt.getList("Composites", 8);
        for (int i = 0; i < compositeList.size(); i++) {
            try {
                discoveredComposites.add(Composite.valueOf(compositeList.getString(i)));
            } catch (IllegalArgumentException ignored) {}
        }

        // Insight
        this.insight = nbt.getInt("Insight");

        // Known Spells
        knownSpells.clear();
        ListTag spellList = nbt.getList("KnownSpells", 10);
        for (int i = 0; i < spellList.size(); i++) {
            knownSpells.add(SpellDNA.deserializeNBT(spellList.getCompound(i)));
        }

        // Selected Spell
        int idx = nbt.getInt("SelectedSpellIndex");
        if (idx >= 0 && idx < knownSpells.size()) {
            selectedSpell = knownSpells.get(idx);
        } else {
            selectedSpell = null;
        }
    }
    public boolean hasSelectedSpell() {
    return selectedSpell != null && !selectedSpell.getAtoms().isEmpty();
}
}