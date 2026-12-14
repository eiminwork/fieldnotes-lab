package com.eotw.weave.network.packet;

import com.eotw.weave.capability.GrimoireProvider;
import net.minecraft.client.Minecraft;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class GrimoireSyncS2CPacket {
    private final CompoundTag grimoireTag;

    public GrimoireSyncS2CPacket(CompoundTag grimoireTag) {
        this.grimoireTag = grimoireTag;
    }

    public GrimoireSyncS2CPacket(FriendlyByteBuf buf) {
        this.grimoireTag = buf.readNbt();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeNbt(grimoireTag);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context context = supplier.get();
        context.enqueueWork(() -> {
            if (Minecraft.getInstance().player != null) {
                Minecraft.getInstance().player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(data -> {
                    data.deserializeNBT(grimoireTag);
                });
            }
        });
        return true;
    }
}
