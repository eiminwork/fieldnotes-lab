package com.eotw.weave.capability;

import com.eotw.weave.core.Race;
import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

public class RaceData implements INBTSerializable<CompoundTag> {
    private Race chosenRace = null;
    private boolean hasChosen = false;

    public Race getChosenRace() { return chosenRace; }
    public boolean hasChosen() { return hasChosen; }

    public void chooseRace(Race race) {
        this.chosenRace = race;
        this.hasChosen = true;
    }

    public void copyFrom(RaceData source) {
        this.chosenRace = source.chosenRace;
        this.hasChosen = source.hasChosen;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putBoolean("HasChosen", hasChosen);
        if (chosenRace != null) {
            tag.putString("Race", chosenRace.name());
        }
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.hasChosen = nbt.getBoolean("HasChosen");
        if (nbt.contains("Race")) {
            try {
                this.chosenRace = Race.valueOf(nbt.getString("Race"));
            } catch (IllegalArgumentException ignored) {
                this.chosenRace = null;
            }
        }
    }
}
