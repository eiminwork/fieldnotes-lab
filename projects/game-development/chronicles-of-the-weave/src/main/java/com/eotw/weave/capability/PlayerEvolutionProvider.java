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

public class PlayerEvolutionProvider implements ICapabilityProvider, INBTSerializable<CompoundTag> {
    public static final Capability<PlayerEvolutionData> PLAYER_EVOLUTION = CapabilityManager.get(new CapabilityToken<PlayerEvolutionData>() {});

    private PlayerEvolutionData evoData = null;
    private final LazyOptional<PlayerEvolutionData> optional = LazyOptional.of(this::createPlayerEvolutionData);

    private PlayerEvolutionData createPlayerEvolutionData() {
        if (this.evoData == null) {
            this.evoData = new PlayerEvolutionData();
        }
        return this.evoData;
    }

    @Override
    public @NotNull <T> LazyOptional<T> getCapability(@NotNull Capability<T> cap, @Nullable Direction side) {
        if (cap == PLAYER_EVOLUTION) {
            return optional.cast();
        }
        return LazyOptional.empty();
    }

    @Override
    public CompoundTag serializeNBT() {
        return createPlayerEvolutionData().serializeNBT();
    }

    @Override
    public void deserializeNBT(CompoundTag nbt) {
        createPlayerEvolutionData().deserializeNBT(nbt);
    }
}
