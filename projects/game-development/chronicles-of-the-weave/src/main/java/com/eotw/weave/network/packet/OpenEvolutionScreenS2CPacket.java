package com.eotw.weave.network.packet;

import com.eotw.weave.client.gui.EvolutionScreen;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

/**
 * Sent from server to client to open the Evolution screen.
 * Triggered when a player crosses an evolution point threshold.
 */
public class OpenEvolutionScreenS2CPacket {

    public OpenEvolutionScreenS2CPacket() {}

    public OpenEvolutionScreenS2CPacket(FriendlyByteBuf buf) {}

    public void toBytes(FriendlyByteBuf buf) {}

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> EvolutionScreen::open);
        });
        return true;
    }
}