package com.eotw.weave.world.block;

import com.eotw.weave.core.Atom;
import com.eotw.weave.registry.WeaveBlockEntities;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import org.jetbrains.annotations.Nullable;

import java.util.HashMap;
import java.util.Map;

public class AtomWellBlockEntity extends BlockEntity {
    private Map<Atom, Float> atomConcentrations = new HashMap<>();

    public AtomWellBlockEntity(BlockPos pos, BlockState state) {
        super(WeaveBlockEntities.ATOM_WELL.get(), pos, state);
    }

    public Map<Atom, Float> getAtomConcentrations() {
        return atomConcentrations;
    }

    @Override
    protected void saveAdditional(CompoundTag tag) {
        super.saveAdditional(tag);
        CompoundTag atoms = new CompoundTag();
        for (Map.Entry<Atom, Float> entry : atomConcentrations.entrySet()) {
            atoms.putFloat(entry.getKey().name(), entry.getValue());
        }
        tag.put("AtomConcentrations", atoms);
    }

    @Override
    public void load(CompoundTag tag) {
        super.load(tag);
        if (tag.contains("AtomConcentrations")) {
            CompoundTag atoms = tag.getCompound("AtomConcentrations");
            atomConcentrations.clear();
            for (String key : atoms.getAllKeys()) {
                Atom a = Atom.fromString(key);
                if (a != null) atomConcentrations.put(a, atoms.getFloat(key));
            }
        }
    }

    @Override
    public CompoundTag getUpdateTag() {
        CompoundTag tag = new CompoundTag();
        saveAdditional(tag);
        return tag;
    }

    @Nullable
    @Override
    public ClientboundBlockEntityDataPacket getUpdatePacket() {
        return ClientboundBlockEntityDataPacket.create(this);
    }
}