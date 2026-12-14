package com.eotw.weave.network.packet;

import com.eotw.weave.capability.PlayerEvolutionProvider;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

/**
 * Sent from client to server when a player chooses an evolution path.
 * The path is permanently added to the player's evolution data.
 */
public class EvolutionChoiceC2SPacket {
    private final String pathId;

    public EvolutionChoiceC2SPacket(String pathId) {
        this.pathId = pathId;
    }

    public EvolutionChoiceC2SPacket(FriendlyByteBuf buf) {
        this.pathId = buf.readUtf();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeUtf(pathId);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer player = ctx.getSender();
            if (player == null) return;

            player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
                // Prevent duplicate paths
                if (!evo.getChosenPaths().contains(pathId)) {
                    evo.addPath(pathId);
                    player.sendSystemMessage(Component.literal(
                            "§b✦ Evolution path recorded: " + pathId
                    ));
                }
            });

            // Sync to client
            com.eotw.weave.network.NetworkHandler.syncAll(player);
        });
        return true;
    }
}