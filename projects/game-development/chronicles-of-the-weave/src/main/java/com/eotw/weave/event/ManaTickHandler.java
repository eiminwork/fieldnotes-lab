package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.ManaProvider;
import com.eotw.weave.core.PlayerStats;
import com.eotw.weave.network.NetworkHandler;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Handles passive mana regeneration every tick.
 * Updates max mana and regen rate from PlayerStats periodically.
 * Syncs mana to client every 10 ticks (0.5s) so HUD updates.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class ManaTickHandler {

    private static final int STATS_REFRESH_INTERVAL = 100; // Refresh stats every 100 ticks (5s)
    private static final int SYNC_INTERVAL = 10;           // Sync mana to client every 10 ticks (0.5s)

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        // Tick mana regen
        player.getCapability(ManaProvider.MANA).ifPresent(mana -> {
            // Refresh stats from pillars/aura every 5 seconds
            if (player.tickCount % STATS_REFRESH_INTERVAL == 0) {
                PlayerStats stats = PlayerStats.calculate(player);
                mana.setMaxMana(stats.getManaPool());
                mana.setRegenPerSecond(stats.getManaRegenPerSecond());
            }
            mana.tickRegen();
            
            // Sync mana to client every 0.5 seconds for HUD updates
            if (player.tickCount % SYNC_INTERVAL == 0) {
                NetworkHandler.syncMana(player);
            }
        });
    }
}
