package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraftforge.common.util.INBTSerializable;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class PlayerEvolutionData implements INBTSerializable<CompoundTag> {
    private int evoPoints = 0;
    private final List<String> chosenPaths = new ArrayList<>();
    /** Tracks which threshold messages have been sent to avoid spamming. */
    private final Set<Integer> triggeredThresholds = new HashSet<>();

    public int getEvoPoints() { return evoPoints; }
    public void addEvoPoints(int amount) { this.evoPoints += amount; }
    public void setEvoPoints(int amount) { this.evoPoints = amount; }

    public List<String> getChosenPaths() { return chosenPaths; }
    public void addPath(String pathName) { this.chosenPaths.add(pathName); }

    public boolean hasTriggeredAt(int threshold) { return triggeredThresholds.contains(threshold); }
    public void markTriggeredAt(int threshold) { triggeredThresholds.add(threshold); }

    public void copyFrom(PlayerEvolutionData source) {
        this.evoPoints = source.evoPoints;
        this.chosenPaths.clear();
        this.chosenPaths.addAll(source.chosenPaths);
        this.triggeredThresholds.clear();
        this.triggeredThresholds.addAll(source.triggeredThresholds);
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putInt("EvoPoints", evoPoints);
        ListTag pathList = new ListTag();
        for (String path : chosenPaths) {
            pathList.add(StringTag.valueOf(path));
        }
        tag.put("Paths", pathList);
        // Save triggered thresholds
        int[] thresholdsArray = triggeredThresholds.stream().mapToInt(Integer::intValue).toArray();
        tag.putIntArray("TriggeredThresholds", thresholdsArray);
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.evoPoints = nbt.getInt("EvoPoints");
        this.chosenPaths.clear();
        ListTag pathList = nbt.getList("Paths", 8); // 8 is StringTag type
        for (int i = 0; i < pathList.size(); i++) {
            this.chosenPaths.add(pathList.getString(i));
        }
        // Load triggered thresholds
        triggeredThresholds.clear();
        if (nbt.contains("TriggeredThresholds")) {
            int[] loaded = nbt.getIntArray("TriggeredThresholds");
            for (int t : loaded) triggeredThresholds.add(t);
        }
    }
}
