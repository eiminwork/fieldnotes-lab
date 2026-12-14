package com.eotw.weave.capability;

import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.capabilities.CapabilityManager;
import net.minecraftforge.common.capabilities.CapabilityToken;
import net.minecraftforge.common.capabilities.ICapabilityProvider;
import net.minecraftforge.common.util.INBTSerializable;
import net.minecraftforge.common.util.LazyOptional;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

public class RaceProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static final Capability<RaceData> RACE = CapabilityManager.get(new CapabilityToken<RaceData>() {});

    private RaceData data = null;
    private final LazyOptional<RaceData> optional = LazyOptional.of(this::getData);

    private RaceData getData() {
        if (this.data == null) this.data = new RaceData();
        return this.data;
    }

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        return cap == RACE ? optional.cast() : LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() { return getData().serializeNBT(); }

    @Override
    public void deserializeNBT(CompoundTag nbt) { getData().deserializeNBT(nbt); }
}
