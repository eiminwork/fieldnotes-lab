package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.AuraMode;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Handles passive aura pool regeneration and random awakening checks.
 * Runs every tick on the server.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class AuraTickHandler {

    private static final int AWAKENING_THRESHOLD = 2000;

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
            if (!aura.isAwakened()) {
                // Check for awakening: strain > threshold, random chance every 100 ticks (~5s)
                if (aura.getStrain() >= AWAKENING_THRESHOLD && player.tickCount % 100 == 0) {
                    if (player.getRandom().nextFloat() < 0.01f) {
                        aura.setAwakened(true);
                        player.sendSystemMessage(net.minecraft.network.chat.Component.literal(
                                "§6✦ AURA AWAKENED ✦ A new energy surges through you."));
                    }
                }
                return;
            }

            // REGEN: Passive aura pool recovery
            float regen = aura.getRank().getRegenPerSec();
            int current = aura.getCurrentPool();
            int max = aura.getRank().getPoolSize();
            if (current < max) {
                int newPool = Math.min(max, current + Math.round(regen / 20f));
                aura.setCurrentPool(newPool);
            }

            // No-damage timeout: if pool at 0, after 10 seconds it auto-recovers to full
            if (current == 0 && player.tickCount % 200 == 0) {
                // Check if player has taken damage recently (last 10s = 200 ticks)
                // Simple approach: recover to full if pool was at 0 for more than 10s
                aura.setCurrentPool(max);
            }
        });
    }
}