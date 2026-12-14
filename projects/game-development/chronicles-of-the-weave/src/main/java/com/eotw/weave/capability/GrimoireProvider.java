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

public class GrimoireProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static final Capability<GrimoireData> GRIMOIRE = CapabilityManager.get(new CapabilityToken<>() {});

    private GrimoireData grimoireData = null;
    private final LazyOptional<GrimoireData> optional = LazyOptional.of(this::createGrimoireData);

    private GrimoireData createGrimoireData() {
        if (this.grimoireData == null) {
            this.grimoireData = new GrimoireData();
        }
        return this.grimoireData;
    }

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        if (cap == GRIMOIRE) {
            return optional.cast();
        }
        return LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() {
        return createGrimoireData().serializeNBT();
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        createGrimoireData().deserializeNBT(nbt);
    }
}
