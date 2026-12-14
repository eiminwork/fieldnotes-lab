package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.FactionProvider;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.npc.Villager;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.*;

/**
 * Phase 6: Faction quest system with reputation rewards.
 * Each faction offers quests based on their biome/culture.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class FactionQuestHandler {

    private static final Map<UUID, FactionQuest> activeQuests = new HashMap<>();
    private static final Random RANDOM = new Random();

    private static final String[][] QUESTS = {
        {"iron_concord", "Mine 10 Iron Ore", "iron_ore", "10"},
        {"iron_concord", "Kill 5 hostile mobs in mountains", "mob_kill", "5"},
        {"sylvan_court", "Gather 10 Berries", "berry", "10"},
        {"sylvan_court", "Tame 1 animal", "tame", "1"},
        {"karak_thal", "Mine 5 Diamonds", "diamond", "5"},
        {"karak_thal", "Trade with 3 villagers", "trade", "3"},
        {"sunken_throne", "Fish 5 items", "fish", "5"},
        {"sunken_throne", "Kill 3 Guardians", "guardian", "3"},
        {"ash_horn", "Kill 10 Blaze", "blaze", "10"},
        {"ash_horn", "Collect 5 Nether Wart", "nether_wart", "5"},
        {"spire_whispers", "Read 3 books", "book", "3"},
        {"spire_whispers", "Craft 2 Enchanted items", "enchant", "2"},
    };

    private record FactionQuest(String faction, String description, long expiryTime, String targetType, int targetAmount, int currentAmount, int reputationReward) {}

    public static void offerQuest(ServerPlayer player, String faction) {
        // Find a quest for this faction
        List<String[]> factionQuests = new ArrayList<>();
        for (String[] q : QUESTS) {
            if (q[0].equals(faction)) factionQuests.add(q);
        }
        if (factionQuests.isEmpty()) return;

        String[] quest = factionQuests.get(RANDOM.nextInt(factionQuests.size()));
        int repReward = 10 + RANDOM.nextInt(20);

        FactionQuest fq = new FactionQuest(quest[0], quest[1],
                System.currentTimeMillis() + 3600000, quest[2], Integer.parseInt(quest[3]), 0, repReward);

        activeQuests.put(player.getUUID(), fq);
        player.sendSystemMessage(Component.literal("§6✦ Faction Quest: §e" + quest[1]));
        player.sendSystemMessage(Component.literal("§7Reputation reward: §a+" + repReward));
    }

    public static void onQuestProgress(ServerPlayer player, String targetType) {
        UUID uuid = player.getUUID();
        if (!activeQuests.containsKey(uuid)) return;

        FactionQuest quest = activeQuests.get(uuid);
        if (!quest.targetType.equals(targetType)) return;
        if (System.currentTimeMillis() > quest.expiryTime) {
            activeQuests.remove(uuid);
            player.sendSystemMessage(Component.literal("§cQuest expired!"));
            return;
        }

        int newProgress = quest.currentAmount + 1;
        activeQuests.put(uuid, new FactionQuest(quest.faction, quest.description, quest.expiryTime,
                quest.targetType, quest.targetAmount, newProgress, quest.reputationReward));

        player.sendSystemMessage(Component.literal("§7Quest progress: §a" + newProgress + "/" + quest.targetAmount));

        if (newProgress >= quest.targetAmount) {
            completeQuest(player, uuid);
        }
    }

    private static void completeQuest(ServerPlayer player, UUID uuid) {
        FactionQuest quest = activeQuests.get(uuid);
        activeQuests.remove(uuid);

        player.getCapability(FactionProvider.FACTION).ifPresent(faction -> {
            faction.addReputation(quest.faction, quest.reputationReward);
            player.sendSystemMessage(Component.literal("§6✦ Quest Complete! +" + quest.reputationReward + " reputation with " + quest.faction));
            player.sendSystemMessage(Component.literal("§7Current tier: §e" + faction.getReputationTier(quest.faction)));
        });
    }

    @SubscribeEvent
    public static void onRightClickVillager(PlayerInteractEvent.EntityInteract event) {
        if (event.getEntity() instanceof ServerPlayer player && event.getTarget() instanceof Villager) {
            String faction = getFactionFromBiome(player);
            if (!activeQuests.containsKey(player.getUUID())) {
                offerQuest(player, faction);
            } else {
                player.sendSystemMessage(Component.literal("§eYou already have an active quest! Complete it first."));
            }
        }
    }

    private static String getFactionFromBiome(ServerPlayer player) {
        String biome = player.level().getBiome(player.blockPosition()).unwrapKey()
                .map(key -> key.location().getPath()).orElse("plains");
        if (biome.contains("mountain") || biome.contains("peak")) return "iron_concord";
        if (biome.contains("forest") || biome.contains("plains")) return "sylvan_court";
        if (biome.contains("cave") || biome.contains("deep")) return "karak_thal";
        if (biome.contains("ocean") || biome.contains("river") || biome.contains("beach")) return "sunken_throne";
        if (biome.contains("nether") || biome.contains("basalt")) return "ash_horn";
        if (biome.contains("end") || biome.contains("highland")) return "spire_whispers";
        return "sylvan_court";
    }
}