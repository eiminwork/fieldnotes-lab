package com.eotw.weave.network.packet;

import com.eotw.weave.magic.SpellCaster;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class SpellCastC2SPacket {
    private final boolean mainHand;
    private final boolean minigameSuccess;

    public SpellCastC2SPacket(boolean mainHand, boolean minigameSuccess) {
        this.mainHand = mainHand;
        this.minigameSuccess = minigameSuccess;
    }

    public SpellCastC2SPacket(FriendlyByteBuf buf) {
        this.mainHand = buf.readBoolean();
        this.minigameSuccess = buf.readBoolean();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeBoolean(mainHand);
        buf.writeBoolean(minigameSuccess);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer player = ctx.getSender();
            if (player == null) return;
            InteractionHand hand = mainHand ? InteractionHand.MAIN_HAND : InteractionHand.OFF_HAND;
            SpellCaster.attemptCast(player, hand, minigameSuccess);
        });
        return true;
    }
}