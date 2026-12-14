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

public class PillarProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static final Capability<PillarData> PILLAR = CapabilityManager.get(new CapabilityToken<PillarData>() {});

    private PillarData pillarData = null;
    private final LazyOptional<PillarData> optional = LazyOptional.of(this::createPillarData);

    private PillarData createPillarData() {
        if (this.pillarData == null) {
            this.pillarData = new PillarData();
        }
        return this.pillarData;
    }

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        if (cap == PILLAR) {
            return optional.cast();
        }
        return LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() {
        return createPillarData().serializeNBT();
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        createPillarData().deserializeNBT(nbt);
    }
}
