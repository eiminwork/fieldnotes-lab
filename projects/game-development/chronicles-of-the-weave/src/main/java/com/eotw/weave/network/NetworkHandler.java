package com.eotw.weave.network;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.capability.ManaProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.network.packet.*;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;

public class NetworkHandler {
    private static SimpleChannel INSTANCE;
    private static int packetId = 0;
    private static int id() { return packetId++; }

    public static void register() {
        SimpleChannel net = NetworkRegistry.ChannelBuilder
                .named(new ResourceLocation(WeaveMod.MOD_ID, "messages"))
                .networkProtocolVersion(() -> "1.0")
                .clientAcceptedVersions(s -> true)
                .serverAcceptedVersions(s -> true)
                .simpleChannel();
        INSTANCE = net;

        // Existing packets
        net.messageBuilder(AtomDataSyncS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(AtomDataSyncS2CPacket::new)
                .encoder(AtomDataSyncS2CPacket::toBytes)
                .consumerMainThread(AtomDataSyncS2CPacket::handle)
                .add();

        net.messageBuilder(GrimoireSyncS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(GrimoireSyncS2CPacket::new)
                .encoder(GrimoireSyncS2CPacket::toBytes)
                .consumerMainThread(GrimoireSyncS2CPacket::handle)
                .add();

        net.messageBuilder(CompositeDiscoveredS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(CompositeDiscoveredS2CPacket::new)
                .encoder(CompositeDiscoveredS2CPacket::toBytes)
                .consumerMainThread(CompositeDiscoveredS2CPacket::handle)
                .add();

        // ManaSync packet (MISSING - was being sent in syncMana but never registered)
        net.messageBuilder(ManaSyncS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(ManaSyncS2CPacket::new)
                .encoder(ManaSyncS2CPacket::toBytes)
                .consumerMainThread(ManaSyncS2CPacket::handle)
                .add();

        // SpellCast packet
        net.messageBuilder(SpellCastC2SPacket.class, id(), NetworkDirection.PLAY_TO_SERVER)
                .decoder(SpellCastC2SPacket::new)
                .encoder(SpellCastC2SPacket::toBytes)
                .consumerMainThread(SpellCastC2SPacket::handle)
                .add();

        // Race packets
        net.messageBuilder(OpenRaceSelectionS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(OpenRaceSelectionS2CPacket::new)
                .encoder(OpenRaceSelectionS2CPacket::toBytes)
                .consumerMainThread(OpenRaceSelectionS2CPacket::handle)
                .add();

        net.messageBuilder(RaceSelectC2SPacket.class, id(), NetworkDirection.PLAY_TO_SERVER)
                .decoder(RaceSelectC2SPacket::new)
                .encoder(RaceSelectC2SPacket::toBytes)
                .consumerMainThread(RaceSelectC2SPacket::handle)
                .add();

        // SelectSpell packet
        net.messageBuilder(SelectSpellC2SPacket.class, id(), NetworkDirection.PLAY_TO_SERVER)
                .decoder(SelectSpellC2SPacket::new)
                .encoder(SelectSpellC2SPacket::toBytes)
                .consumerMainThread(SelectSpellC2SPacket::handle)
                .add();

        // Evolution packets
        net.messageBuilder(EvolutionChoiceC2SPacket.class, id(), NetworkDirection.PLAY_TO_SERVER)
                .decoder(EvolutionChoiceC2SPacket::new)
                .encoder(EvolutionChoiceC2SPacket::toBytes)
                .consumerMainThread(EvolutionChoiceC2SPacket::handle)
                .add();

        net.messageBuilder(OpenEvolutionScreenS2CPacket.class, id(), NetworkDirection.PLAY_TO_CLIENT)
                .decoder(OpenEvolutionScreenS2CPacket::new)
                .encoder(OpenEvolutionScreenS2CPacket::toBytes)
                .consumerMainThread(OpenEvolutionScreenS2CPacket::handle)
                .add();
    }

    // Sending methods
    public static <MSG> void sendToServer(MSG message) {
        INSTANCE.sendToServer(message);
    }

    public static <MSG> void sendToPlayer(MSG message, ServerPlayer player) {
        INSTANCE.send(PacketDistributor.PLAYER.with(() -> player), message);
    }

    public static void syncAtomData(ServerPlayer player) {
        player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
            sendToPlayer(new AtomDataSyncS2CPacket(data.serializeNBT()), player);
        });
    }

    public static void syncGrimoire(ServerPlayer player) {
        player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(data -> {
            sendToPlayer(new GrimoireSyncS2CPacket(data.serializeNBT()), player);
        });
    }

    public static void syncMana(ServerPlayer player) {
        player.getCapability(ManaProvider.MANA).ifPresent(data -> {
            sendToPlayer(new ManaSyncS2CPacket(data.getCurrentMana(), data.getMaxMana()), player);
        });
    }

    public static void syncAll(ServerPlayer player) {
        syncAtomData(player);
        syncGrimoire(player);
        syncMana(player);
    }
}