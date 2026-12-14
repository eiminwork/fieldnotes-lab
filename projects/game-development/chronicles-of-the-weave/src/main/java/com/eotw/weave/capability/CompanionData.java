package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.*;

/**
 * NPC Companion persistent data per companion.
 * Tracks talent rank, personality axes, learnt spells, class, bond, and offline simulation state.
 */
public class CompanionData implements INBTSerializable<CompoundTag> {
    private UUID companionId = UUID.randomUUID();
    private String name = "Unknown";
    private String species = "Humanoid";

    // Talent rank: 0=COMMON, 1=EXCEPTIONAL, 2=HEROIC, 3=MYTHIC, 4=LEGENDARY
    private int talentRank = 0;
    // Class: -1=none, 0=Vanguard, 1=Blaster, 2=Warden, 3=Skirmisher
    private int classType = -1;

    // Destiny Quest data
    private String destinyQuestId = "";
    private boolean destinyQuestComplete = false;

    // Stats
    private int maxHp = 40;
    private int currentHp = 40;
    private int kills = 0;
    private int spellsCast = 0;
    private int daysSurvived = 0;
    private int evoPoints = 0;

    // Atom fluencies (Map<AtomName, Float>)
    private final Map<String, Float> atoms = new HashMap<>();

    // Learnt spells (form names or behavior names)
    private final List<String> learntSpells = new ArrayList<>();

    // Personality matrix: 0-100 per axis
    // Altruism(0) vs Pragmatism(100)
    // Curiosity(0) vs Cautiousness(100)
    // Loyalty(0) vs Ambition(100)
    private int altruismScore = 50; // 0=altruistic, 100=pragmatic
    private int curiosityScore = 50; // 0=curious, 100=cautious
    private int loyaltyScore = 70;   // 0=loyal, 100=ambitious

    // Bond to player (0-1000)
    private int bond = 0;

    // Offline simulation data
    private long lastSimulationTick = 0;
    private boolean atDeathsDoor = false;

    // Current command state: 0=FOLLOW, 1=WAIT, 2=ATTACK
    private int commandState = 0;

    public CompanionData() {}

    // --- Talent Rank ---
    public int getTalentRank() { return talentRank; }
    public String getTalentRankName() {
        return switch (talentRank) {
            case 0 -> "Common";
            case 1 -> "Exceptional";
            case 2 -> "Heroic";
            case 3 -> "Mythic";
            case 4 -> "Legendary";
            default -> "Common";
        };
    }
    public void setTalentRank(int rank) { this.talentRank = Math.min(4, Math.max(0, rank)); }
    public void promoteTalentRank() { if (talentRank < 4) talentRank++; }

    // --- Class ---
    public int getClassType() { return classType; }
    public String getClassName() {
        return switch (classType) {
            case 0 -> "Vanguard";
            case 1 -> "Blaster";
            case 2 -> "Warden";
            case 3 -> "Skirmisher";
            default -> "None";
        };
    }
    public void setClassType(int type) { this.classType = type; }

    // --- Destiny Quest ---
    public String getDestinyQuestId() { return destinyQuestId; }
    public void setDestinyQuestId(String id) { this.destinyQuestId = id; }
    public boolean isDestinyQuestComplete() { return destinyQuestComplete; }
    public void setDestinyQuestComplete(boolean val) { this.destinyQuestComplete = val; }

    // --- Stats ---
    public int getMaxHp() { return maxHp; }
    public void setMaxHp(int hp) { this.maxHp = Math.max(10, hp); }
    public int getCurrentHp() { return currentHp; }
    public void setCurrentHp(int hp) { this.currentHp = Math.max(0, Math.min(maxHp, hp)); }
    public void heal(int amount) { this.currentHp = Math.min(maxHp, this.currentHp + amount); }
    public void damage(int amount) { this.currentHp = Math.max(0, this.currentHp - amount); }
    public boolean isAlive() { return currentHp > 0; }

    public int getKills() { return kills; }
    public void addKill() { this.kills++; }
    public int getSpellsCast() { return spellsCast; }
    public void addSpellCast() { this.spellsCast++; }
    public int getDaysSurvived() { return daysSurvived; }
    public void addDaySurvived() { this.daysSurvived++; }
    public int getEvoPoints() { return evoPoints; }
    public void addEvoPoints(int amount) { this.evoPoints += amount; }

    // --- Atoms ---
    public Map<String, Float> getAtoms() { return atoms; }
    public float getAtom(String atomName) { return atoms.getOrDefault(atomName, 0f); }
    public void addAtomFluency(String atomName, float amount) {
        atoms.put(atomName, Math.min(1.0f, atoms.getOrDefault(atomName, 0f) + amount));
    }

    // --- Spells ---
    public List<String> getLearntSpells() { return learntSpells; }
    public void learnSpell(String spellName) { if (!learntSpells.contains(spellName)) learntSpells.add(spellName); }
    public boolean knowsSpell(String spellName) { return learntSpells.contains(spellName); }

    // --- Personality ---
    public int getAltruismScore() { return altruismScore; }
    public void setAltruismScore(int val) { this.altruismScore = Math.max(0, Math.min(100, val)); }
    public int getCuriosityScore() { return curiosityScore; }
    public void setCuriosityScore(int val) { this.curiosityScore = Math.max(0, Math.min(100, val)); }
    public int getLoyaltyScore() { return loyaltyScore; }
    public void setLoyaltyScore(int val) { this.loyaltyScore = Math.max(0, Math.min(100, val)); }

    // --- Bond ---
    public int getBond() { return bond; }
    public void setBond(int val) { this.bond = Math.max(0, Math.min(1000, val)); }
    public void addBond(int amount) { this.bond = Math.max(0, Math.min(1000, this.bond + amount)); }

    // --- Offline Sim ---
    public long getLastSimulationTick() { return lastSimulationTick; }
    public void setLastSimulationTick(long tick) { this.lastSimulationTick = tick; }
    public boolean isAtDeathsDoor() { return atDeathsDoor; }
    public void setAtDeathsDoor(boolean val) { this.atDeathsDoor = val; }

    // --- Command ---
    public int getCommandState() { return commandState; }
    public void setCommandState(int state) { this.commandState = state % 3; }

    // --- Identification ---
    public UUID getCompanionId() { return companionId; }
    public void setCompanionId(UUID id) { this.companionId = id; }
    public String getName() { return name; }
    public void setName(String n) { this.name = n; }
    public String getSpecies() { return species; }
    public void setSpecies(String s) { this.species = s; }

    // --- Damage/Talent bonuses ---
    public float getDamageBonus() {
        return switch (talentRank) {
            case 0 -> 1.0f;
            case 1 -> 1.2f;
            case 2 -> 1.4f;
            case 3 -> 1.6f;
            case 4 -> 2.0f;
            default -> 1.0f;
        };
    }

    public int getBonusSpellSlots() {
        return talentRank >= 1 ? 1 : 0;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putUUID("CompanionId", companionId);
        tag.putString("Name", name);
        tag.putString("Species", species);
        tag.putInt("TalentRank", talentRank);
        tag.putInt("ClassType", classType);
        tag.putString("DestinyQuestId", destinyQuestId);
        tag.putBoolean("DestinyQuestComplete", destinyQuestComplete);
        tag.putInt("MaxHp", maxHp);
        tag.putInt("CurrentHp", currentHp);
        tag.putInt("Kills", kills);
        tag.putInt("SpellsCast", spellsCast);
        tag.putInt("DaysSurvived", daysSurvived);
        tag.putInt("EvoPoints", evoPoints);
        tag.putInt("Altruism", altruismScore);
        tag.putInt("Curiosity", curiosityScore);
        tag.putInt("Loyalty", loyaltyScore);
        tag.putInt("Bond", bond);
        tag.putLong("LastSimTick", lastSimulationTick);
        tag.putBoolean("AtDeathsDoor", atDeathsDoor);
        tag.putInt("CommandState", commandState);

        // Atoms
        CompoundTag atomTag = new CompoundTag();
        for (Map.Entry<String, Float> e : atoms.entrySet()) {
            atomTag.putFloat(e.getKey(), e.getValue());
        }
        tag.put("Atoms", atomTag);

        // Spells
        ListTag spellList = new ListTag();
        for (String s : learntSpells) {
            spellList.add(StringTag.valueOf(s));
        }
        tag.put("LearntSpells", spellList);

        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        if (nbt.hasUUID("CompanionId")) companionId = nbt.getUUID("CompanionId");
        name = nbt.getString("Name");
        species = nbt.getString("Species");
        talentRank = nbt.getInt("TalentRank");
        classType = nbt.getInt("ClassType");
        destinyQuestId = nbt.getString("DestinyQuestId");
        destinyQuestComplete = nbt.getBoolean("DestinyQuestComplete");
        maxHp = nbt.getInt("MaxHp");
        currentHp = nbt.getInt("CurrentHp");
        kills = nbt.getInt("Kills");
        spellsCast = nbt.getInt("SpellsCast");
        daysSurvived = nbt.getInt("DaysSurvived");
        evoPoints = nbt.getInt("EvoPoints");
        altruismScore = nbt.getInt("Altruism");
        curiosityScore = nbt.getInt("Curiosity");
        loyaltyScore = nbt.getInt("Loyalty");
        bond = nbt.getInt("Bond");
        lastSimulationTick = nbt.getLong("LastSimTick");
        atDeathsDoor = nbt.getBoolean("AtDeathsDoor");
        commandState = nbt.getInt("CommandState");

        atoms.clear();
        CompoundTag atomTag = nbt.getCompound("Atoms");
        for (String key : atomTag.getAllKeys()) {
            atoms.put(key, atomTag.getFloat(key));
        }

        learntSpells.clear();
        ListTag spellList = nbt.getList("LearntSpells", 8);
        for (int i = 0; i < spellList.size(); i++) {
            learntSpells.add(spellList.getString(i));
        }
    }
}