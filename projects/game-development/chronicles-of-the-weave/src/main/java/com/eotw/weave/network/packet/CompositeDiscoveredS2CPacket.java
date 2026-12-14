package com.eotw.weave.network.packet;

import com.eotw.weave.client.ClientEffects;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class CompositeDiscoveredS2CPacket {
    private final String compositeName;
    private final String message;

    public CompositeDiscoveredS2CPacket(String compositeName, String message) {
        this.compositeName = compositeName;
        this.message = message;
    }

    public CompositeDiscoveredS2CPacket(FriendlyByteBuf buf) {
        this.compositeName = buf.readUtf();
        this.message = buf.readUtf();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeUtf(compositeName);
        buf.writeUtf(message);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context context = supplier.get();
        context.enqueueWork(() -> ClientEffects.onCompositeDiscovered(compositeName, message));
        return true;
    }
}
