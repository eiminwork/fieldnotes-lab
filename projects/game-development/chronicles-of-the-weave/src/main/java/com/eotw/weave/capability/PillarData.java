package com.eotw.weave.capability;

import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.util.INBTSerializable;

public class PillarData implements INBTSerializable<CompoundTag> {
    private int body = 0;
    private int mind = 0;
    private int soul = 0;

    public int getBody() { return body; }
    public void addBody(int amount) { this.body = Math.min(100, this.body + amount); }

    public int getMind() { return mind; }
    public void addMind(int amount) { this.mind = Math.min(100, this.mind + amount); }

    public int getSoul() { return soul; }
    public void addSoul(int amount) { this.soul = Math.min(100, this.soul + amount); }

    public void copyFrom(PillarData source) {
        this.body = source.body;
        this.mind = source.mind;
        this.soul = source.soul;
    }

    @Override
    public CompoundTag serializeNBT() {
        CompoundTag tag = new CompoundTag();
        tag.putInt("Body", body);
        tag.putInt("Mind", mind);
        tag.putInt("Soul", soul);
        return tag;
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        this.body = nbt.getInt("Body");
        this.mind = nbt.getInt("Mind");
        this.soul = nbt.getInt("Soul");
    }
}
