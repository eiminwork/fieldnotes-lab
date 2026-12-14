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

public class CompanionProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static Capability<CompanionData> COMPANION = CapabilityManager.get(new CapabilityToken<>() {});

    private CompanionData data = null;
    private final LazyOptional<CompanionData> optional = LazyOptional.of(this::getData);

    private CompanionData getData() {
        if (this.data == null) {
            this.data = new CompanionData();
        }
        return this.data;
    }

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        if (cap == COMPANION) {
            return optional.cast();
        }
        return LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() {
        return getData().serializeNBT();
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        getData().deserializeNBT(nbt);
    }
}