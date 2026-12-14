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

public class FactionProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static final Capability<FactionData> FACTION = CapabilityManager.get(new CapabilityToken<>() {});

    private final FactionData data = new FactionData();
    private final LazyOptional<FactionData> optional = LazyOptional.of(() -> data);

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        return cap == FACTION ? optional.cast() : LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() { return data.serializeNBT(); }

    @Override
    public void deserializeNBT(CompoundTag nbt) { data.deserializeNBT(nbt); }
}