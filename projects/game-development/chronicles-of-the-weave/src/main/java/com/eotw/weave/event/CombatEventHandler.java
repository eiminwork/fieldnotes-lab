package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PillarProvider;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.capability.PlayerEvolutionProvider;
import com.eotw.weave.core.AuraMode;
import com.eotw.weave.core.AuraRank;
import com.eotw.weave.core.Rarity;
import com.eotw.weave.core.RarityScoreEngine;
import com.eotw.weave.item.ItemGenerator;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.OpenEvolutionScreenS2CPacket;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.entity.living.LivingAttackEvent;
import net.minecraftforge.event.entity.living.LivingDeathEvent;
import net.minecraftforge.event.entity.living.LivingHurtEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.Random;

/**
 * Handles strain accumulation, aura awakening, pillar XP, evolution points,
 * AND aura mode damage modulation (OFFENSE adds damage, DEFENSE reduces incoming).
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class CombatEventHandler {
    private static final Random RANDOM = new Random();
    private static final int AWAKENING_THRESHOLD = 2000;
    private static final float AWAKENING_CHANCE = 0.005f;

    @SubscribeEvent
    public static void onLivingAttack(LivingAttackEvent event) {
        // When a player attacks an entity
        if (event.getSource().getEntity() instanceof ServerPlayer player) {
            // Add strain
            player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                int strainAmount = Math.max(1, (int) (event.getAmount() * 10));
                aura.addStrain(strainAmount);
            });

            // Add evolution points
            player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
                int evoAmount = Math.max(1, (int) (event.getAmount() * 2));
                evo.addEvoPoints(evoAmount);
                checkEvolutionTrigger(player, evo);
            });

            // Add Body pillar XP
            player.getCapability(PillarProvider.PILLAR).ifPresent(pillar -> {
                pillar.addBody(1);
            });
        }

        // When a player is attacked
        if (event.getEntity() instanceof ServerPlayer player) {
            player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                int strainAmount = Math.max(1, (int) (event.getAmount() * 10));
                aura.addStrain(strainAmount);
            });

            player.getCapability(PillarProvider.PILLAR).ifPresent(pillar -> {
                pillar.addBody(1);
            });
        }
    }

    @SubscribeEvent
    public static void onLivingHurt(LivingHurtEvent event) {
        // --- OFFENSE MODE: Player dealing damage gets bonus ---
        if (event.getSource().getEntity() instanceof ServerPlayer attacker) {
            attacker.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                if (aura.isAwakened() && aura.getMode() == AuraMode.OFFENSE) {
                    float offenseBonus = aura.getRank().getOffenseBonus(); // e.g. 0.80 for Diamond = +80%
                    if (offenseBonus > 0 && aura.getCurrentPool() >= 5) {
                        event.setAmount(event.getAmount() * (1.0f + offenseBonus));
                        aura.setCurrentPool(aura.getCurrentPool() - 5); // Costs 5 pool per hit in OFFENSE
                    }
                }
            });
        }

        // --- DEFENSE MODE: Player taking damage gets reduction ---
        if (event.getEntity() instanceof ServerPlayer defender) {
            defender.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                if (aura.isAwakened() && aura.getMode() == AuraMode.DEFENSE) {
                    float defenseReduction = aura.getRank().getDefenseReduction(); // e.g. 0.55 for Diamond = -55%
                    if (defenseReduction > 0 && aura.getCurrentPool() >= 10) {
                        event.setAmount(event.getAmount() * (1.0f - defenseReduction));
                        aura.setCurrentPool(aura.getCurrentPool() - 10); // Costs 10 pool per hit taken in DEFENSE
                    }
                }

                // Check for awakening (strain > threshold + random chance)
                checkAwakening(defender, aura);
            });
        }
    }

    @SubscribeEvent
    public static void onLivingDeath(LivingDeathEvent event) {
        if (event.getSource().getEntity() instanceof ServerPlayer player) {
            player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
                int bonus = event.getEntity() instanceof Player ? 25 : 10;
                evo.addEvoPoints(bonus);
                checkEvolutionTrigger(player, evo);
            });

            player.getCapability(com.eotw.weave.capability.PlayerAtomProvider.PLAYER_ATOM).ifPresent(atoms -> {
                atoms.addFluency(com.eotw.weave.core.Atom.DEATH, 0.002f);
                NetworkHandler.syncAtomData(player);
            });

            // Rarity score uses computeNaturalScore as a simplified evaluation
            int score = 0;
            if (event.getEntity().level() instanceof net.minecraft.server.level.ServerLevel serverLevel) {
                score = RarityScoreEngine.computeNaturalScore(serverLevel,
                    event.getEntity().getX(), event.getEntity().getY(), event.getEntity().getZ());
            }
            Rarity dropRarity = Rarity.fromScore(score);
            if (dropRarity.ordinal() >= Rarity.RARE.ordinal()) {
                ItemStack drop = ItemGenerator.generateBossDrop(dropRarity);
                event.getEntity().spawnAtLocation(drop);
                player.sendSystemMessage(Component.literal("§6✦ Boss drop: " + drop.getHoverName().getString() + " ✦"));
            }
        }
    }

    private static void checkAwakening(ServerPlayer player, com.eotw.weave.capability.PlayerAuraData aura) {
        if (aura.isAwakened()) return;
        if (aura.getStrain() < AWAKENING_THRESHOLD) return;

        float chance = AWAKENING_CHANCE;
        if (RANDOM.nextFloat() < chance) {
            aura.setAwakened(true);
            player.sendSystemMessage(Component.literal("§6✦ AURA AWAKENED ✦"));
            player.sendSystemMessage(Component.literal(
                    "§eA new energy surges through you. Your latent power has finally stirred."
            ));
            NetworkHandler.syncAll(player);
        }
    }

    public static void checkEvolutionTrigger(ServerPlayer player, com.eotw.weave.capability.PlayerEvolutionData evo) {
        int[] thresholds = {100, 250, 500, 1000, 2000, 5000, 10000};
        for (int threshold : thresholds) {
            if (evo.getEvoPoints() >= threshold && !evo.hasTriggeredAt(threshold)) {
                evo.markTriggeredAt(threshold);
                player.sendSystemMessage(Component.literal(
                        "§b✦ Evolution Available! You have reached " + threshold + " evolution points."
                ));
                NetworkHandler.sendToPlayer(new OpenEvolutionScreenS2CPacket(), player);
            }
        }
    }
}