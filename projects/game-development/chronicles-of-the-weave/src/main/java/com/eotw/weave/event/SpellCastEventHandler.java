package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.capability.PillarProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.capability.PlayerEvolutionProvider;
import com.eotw.weave.core.Atom;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.magic.SpellCaster;
import com.eotw.weave.network.NetworkHandler;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.List;

/**
 * Handles spellcasting-related progression:
 * - Mind pillar XP from casting
 * - Soul pillar XP from minigame passes
 * - Spell evolution at 100/500/1500 casts
 * - Insight from flawless minigames
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class SpellCastEventHandler {

    /**
     * Called after a successful spell cast to award progression.
     * Hooked into SpellCaster.attemptCast() via a static callback.
     */
    public static void onSpellCast(ServerPlayer player, SpellDNA dna, boolean minigameSuccess, boolean flawless) {
        // Mind pillar XP from casting
        player.getCapability(PillarProvider.PILLAR).ifPresent(pillar -> {
            pillar.addMind(1);
        });

        // Evolution points from casting
        player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
            int evoAmount = minigameSuccess ? 3 : 1;
            evo.addEvoPoints(evoAmount);
            CombatEventHandler.checkEvolutionTrigger(player, evo);
        });

        // Insight from flawless minigames
        if (flawless) {
            player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                grimoire.addInsight(1);
                NetworkHandler.syncGrimoire(player);
                player.sendSystemMessage(Component.literal(
                        "§b✦ Flawless cast! +1 Insight."
                ));
            });
        }

        // Spell evolution milestones
        if (dna != null) {
            checkSpellEvolution(player, dna);

            // Random atom gain from casting (small, 0.001 per cast to dominant atom)
            Atom dominant = SpellCaster.getDominantAtom(dna);
            if (dominant != null) {
                player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(atoms -> {
                    atoms.addFluency(dominant, 0.001f);
                    NetworkHandler.syncAtomData(player);
                });
            }
        }
    }

    /**
     * Called after a minigame is completed (win or fail).
     * Awards Soul pillar XP on success.
     */
    public static void onMinigameComplete(ServerPlayer player, boolean success) {
        if (success) {
            player.getCapability(PillarProvider.PILLAR).ifPresent(pillar -> {
                pillar.addSoul(1);
            });
        }
    }

    /**
     * Check if the spell has crossed an evolution milestone.
     * At 100, 500, and 1500 usageXP, notify the player.
     */
    private static void checkSpellEvolution(ServerPlayer player, SpellDNA dna) {
        int xp = dna.getUsageXP();

        for (int milestone : SpellDNA.EVOLUTION_MILESTONES) {
            if (xp >= milestone && !dna.hasMilestoneBeenOfferered(milestone)) {
                dna.markMilestoneOfferered(milestone);
                player.sendSystemMessage(Component.literal(
                        "§d✦ Your spell \"" + dna.getForm() + "\" has reached " + milestone + " casts!"
                ));
                player.sendSystemMessage(Component.literal(
                        "§7Open your Grimoire and select the spell to evolve it."
                ));
                break; // Only notify for the first un-offered milestone
            }
        }
    }
}