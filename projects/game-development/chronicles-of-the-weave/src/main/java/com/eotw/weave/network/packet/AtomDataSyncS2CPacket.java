package com.eotw.weave.network.packet;

import com.eotw.weave.capability.PlayerAtomData;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.client.hud.AtomGainHudEffect;
import com.eotw.weave.core.Atom;
import net.minecraft.client.Minecraft;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class AtomDataSyncS2CPacket {
    private final CompoundTag atomDataTag;

    public AtomDataSyncS2CPacket(CompoundTag atomDataTag) {
        this.atomDataTag = atomDataTag;
    }

    public AtomDataSyncS2CPacket(FriendlyByteBuf buf) {
        this.atomDataTag = buf.readNbt();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeNbt(atomDataTag);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context context = supplier.get();
        context.enqueueWork(() -> {
            if (Minecraft.getInstance().player != null) {
                Minecraft.getInstance().player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                    // Snapshot old fluencies to detect increases
                    java.util.Map<Atom, Float> oldFluencies = new java.util.HashMap<>();
                    for (Atom atom : Atom.values()) {
                        oldFluencies.put(atom, data.getFluency(atom));
                    }

                    data.deserializeNBT(atomDataTag);

                    // Check for fluency increases and trigger vignette
                    float maxIncrease = 0f;
                    Atom maxAtom = null;
                    for (Atom atom : Atom.values()) {
                        float oldVal = oldFluencies.getOrDefault(atom, 0f);
                        float newVal = data.getFluency(atom);
                        float increase = newVal - oldVal;
                        if (increase > 0.005f && increase > maxIncrease) {
                            maxIncrease = increase;
                            maxAtom = atom;
                        }
                    }

                    if (maxAtom != null) {
                        AtomGainHudEffect.trigger(maxAtom.getColorHex());
                    }
                });
            }
        });
        return true;
    }
}
