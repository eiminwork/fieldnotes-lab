package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.*;
import com.eotw.weave.command.WeaveCommands;
import com.eotw.weave.core.Race;
import com.eotw.weave.entity.NPCCompanionEntity;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.OpenRaceSelectionS2CPacket;
import com.eotw.weave.event.ArmorSetBonusHandler;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.player.Player;
import net.minecraftforge.common.capabilities.RegisterCapabilitiesEvent;
import net.minecraftforge.event.AttachCapabilitiesEvent;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.List;

@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class ModEvents {

    @SubscribeEvent
    public static void onAttachCapabilitiesPlayer(AttachCapabilitiesEvent<Entity> event) {
        if (event.getObject() instanceof Player) {
            // Atom
            if (!event.getObject().getCapability(PlayerAtomProvider.PLAYER_ATOM).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "atom_properties"), new PlayerAtomProvider());
            }
            // Aura
            if (!event.getObject().getCapability(PlayerAuraProvider.PLAYER_AURA).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "aura_properties"), new PlayerAuraProvider());
            }
            // Evolution
            if (!event.getObject().getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "evolution_properties"), new PlayerEvolutionProvider());
            }
            // Pillar
            if (!event.getObject().getCapability(PillarProvider.PILLAR).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "pillar_properties"), new PillarProvider());
            }
            // Grimoire
            if (!event.getObject().getCapability(GrimoireProvider.GRIMOIRE).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "grimoire_properties"), new GrimoireProvider());
            }
            // Mana
            if (!event.getObject().getCapability(ManaProvider.MANA).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "mana_properties"), new ManaProvider());
            }
            // Race
            if (!event.getObject().getCapability(RaceProvider.RACE).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "race_properties"), new RaceProvider());
            }
            // Faction
            if (!event.getObject().getCapability(FactionProvider.FACTION).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "faction_properties"), new FactionProvider());
            }
            // SLP
            if (!event.getObject().getCapability(SLPProvider.SLP).isPresent()) {
                event.addCapability(new ResourceLocation(WeaveMod.MOD_ID, "slp_properties"), new SLPProvider());
            }
        }
    }

    @SubscribeEvent
    public static void onPlayerLoggedIn(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer player) {
            // Sync existing capabilities
            player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> data.bindPlayer(player));
            NetworkHandler.syncAll(player);

            // Race selection
            player.getCapability(RaceProvider.RACE).ifPresent(raceData -> {
                if (!raceData.hasChosen()) {
                    long worldSeed = player.serverLevel().getSeed();
                    long playerMost = player.getUUID().getMostSignificantBits();
                    List<Race> pool = Race.selectPoolFor(worldSeed, playerMost);
                    NetworkHandler.sendToPlayer(new OpenRaceSelectionS2CPacket(pool), player);
                }
            });

            // Offline simulation for companions
            var serverLevel = player.serverLevel();
            if (!serverLevel.isClientSide) {
                // Find all companion entities owned by this player and simulate
                serverLevel.getEntities().getAll().forEach(entity -> {
                    if (entity instanceof NPCCompanionEntity companion && companion.getOwnerUUID() != null
                            && companion.getOwnerUUID().equals(player.getUUID())) {
                        OfflineSimHandler.simulateForPlayer(player,
                                List.of(companion.getCompanionData()), serverLevel);
                    }
                });
            }
        }
    }

    @SubscribeEvent
    public static void onPlayerRespawn(PlayerEvent.PlayerRespawnEvent event) {
        if (event.getEntity() instanceof ServerPlayer player) {
            player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> data.bindPlayer(player));
            NetworkHandler.syncAll(player);
        }
    }

    @SubscribeEvent
    public static void onPlayerCloned(PlayerEvent.Clone event) {
        if (event.isWasDeath()) {
            // Copy all capabilities
            event.getOriginal().getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(oldStore -> {
                event.getEntity().getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(oldStore -> {
                event.getEntity().getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(oldStore -> {
                event.getEntity().getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(PillarProvider.PILLAR).ifPresent(oldStore -> {
                event.getEntity().getCapability(PillarProvider.PILLAR).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(GrimoireProvider.GRIMOIRE).ifPresent(oldStore -> {
                event.getEntity().getCapability(GrimoireProvider.GRIMOIRE).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(RaceProvider.RACE).ifPresent(oldStore -> {
                event.getEntity().getCapability(RaceProvider.RACE).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(ManaProvider.MANA).ifPresent(oldStore -> {
                event.getEntity().getCapability(ManaProvider.MANA).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
            event.getOriginal().getCapability(SLPProvider.SLP).ifPresent(oldStore -> {
                event.getEntity().getCapability(SLPProvider.SLP).ifPresent(newStore -> newStore.copyFrom(oldStore));
            });
        }
    }

    @SubscribeEvent
    public static void onCommandsRegister(RegisterCommandsEvent event) {
        WeaveCommands.register(event.getDispatcher());
    }

    @Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, bus = Mod.EventBusSubscriber.Bus.FORGE)
    public static class ForgeBusEvents {
        @SubscribeEvent
        public static void onPlayerTick(net.minecraftforge.event.TickEvent.PlayerTickEvent event) {
            ArmorSetBonusHandler.onPlayerTick(event);
        }
    }

    @Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, bus = Mod.EventBusSubscriber.Bus.MOD)
    public static class ModEventBusEvents {
        @SubscribeEvent
        public static void onRegisterCapabilities(RegisterCapabilitiesEvent event) {
            event.register(PlayerAtomData.class);
            event.register(PlayerAuraData.class);
            event.register(PlayerEvolutionData.class);
            event.register(PillarData.class);
            event.register(GrimoireData.class);
            event.register(RaceData.class);
            event.register(ManaData.class);
            event.register(FactionData.class);
            event.register(CompanionData.class);
            event.register(SLPData.class);
        }
    }
}