package com.eotw.weave.world;

import com.eotw.weave.WeaveMod;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.saveddata.SavedData;

/**
 * Global Event Data — primarily the Weave Fracture system.
 * Weave Fractures occur every 30 real-days, lasting 1 hour.
 * During a Fracture: all player atom fluencies +0.10, massive storms, 
 * rare composite bosses spawn frequently, cosmic spawn conditions met.
 * At the end, a permanent Weave Scar remains in the chunk with most players.
 */
public class GlobalEventData extends SavedData {
    private static final String DATA_NAME = WeaveMod.MOD_ID + "_global_events";

    private long lastFractureTime = 0; // Game time of last fracture
    private boolean fractureActive = false;
    private long fractureEndTime = 0;
    private int fractureCount = 0;

    // Next fracture due at: lastFractureTime + FRACTURE_INTERVAL_TICKS
    private static final long FRACTURE_INTERVAL_TICKS = 72000L * 30; // 30 real days = ~30min if 20tps
    // In real-time: 30 days * 24000 ticks/day = 720000 ticks
    // But for testing: 72000 ticks = ~1 hour

    public long getLastFractureTime() { return lastFractureTime; }
    public boolean isFractureActive() { return fractureActive; }
    public int getFractureCount() { return fractureCount; }

    /** Check if a fracture should start. Called each server tick. */
    public void tick(ServerLevel level) {
        long gameTime = level.getGameTime();

        if (fractureActive) {
            if (gameTime >= fractureEndTime) {
                endFracture(level);
            }
        } else {
            // Check if enough time has passed
            if (lastFractureTime == 0) {
                lastFractureTime = gameTime;
                setDirty();
                return;
            }
            if (gameTime - lastFractureTime >= FRACTURE_INTERVAL_TICKS) {
                startFracture(level);
            }
        }
    }

    private void startFracture(ServerLevel level) {
        fractureActive = true;
        fractureEndTime = level.getGameTime() + 72000; // 1 hour (72000 ticks)
        fractureCount++;
        lastFractureTime = level.getGameTime();
        setDirty();

        // Broadcast to all players
        var msg = net.minecraft.network.chat.Component.literal(
                "§5§l✦ WEAVE FRACTURE ✦\n§dThe Weave trembles. All atoms spike for 1 hour!"
        );
        for (ServerPlayer player : level.players()) {
            player.sendSystemMessage(msg);

            // Apply +0.10 to all atom fluencies
            player.getCapability(com.eotw.weave.capability.PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                for (com.eotw.weave.core.Atom atom : com.eotw.weave.core.Atom.values()) {
                    float current = data.getFluency(atom);
                    data.setFluency(atom, Math.min(1.0f, current + 0.10f));
                }
            });
        }

        // Record in Hall of Heroes
        HallOfHeroesData.get(level).recordLegendaryEvent(
                "Weave Fracture #" + fractureCount + " began",
                "THE SERVER",
                System.currentTimeMillis()
        );
    }

    private void endFracture(ServerLevel level) {
        fractureActive = false;
        setDirty();

        // Broadcast end
        var msg = net.minecraft.network.chat.Component.literal(
                "§5The Weave stabilizes. The Fracture has passed."
        );
        for (ServerPlayer player : level.players()) {
            player.sendSystemMessage(msg);

            // Remove the +0.10 bonus
            player.getCapability(com.eotw.weave.capability.PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                for (com.eotw.weave.core.Atom atom : com.eotw.weave.core.Atom.values()) {
                    float current = data.getFluency(atom);
                    data.setFluency(atom, Math.max(0f, current - 0.10f));
                }
            });
        }

        // Record in Hall of Heroes
        HallOfHeroesData.get(level).recordLegendaryEvent(
                "Weave Fracture #" + fractureCount + " ended",
                "THE SERVER",
                System.currentTimeMillis()
        );
    }

    // SavedData

    public static GlobalEventData get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(GlobalEventData::new, GlobalEventData::new, DATA_NAME);
    }

    public GlobalEventData() {}

    public GlobalEventData(CompoundTag tag) {
        this.lastFractureTime = tag.getLong("LastFracture");
        this.fractureActive = tag.getBoolean("FractureActive");
        this.fractureEndTime = tag.getLong("FractureEnd");
        this.fractureCount = tag.getInt("FractureCount");
    }

    @Override
    public CompoundTag save(CompoundTag tag) {
        tag.putLong("LastFracture", lastFractureTime);
        tag.putBoolean("FractureActive", fractureActive);
        tag.putLong("FractureEnd", fractureEndTime);
        tag.putInt("FractureCount", fractureCount);
        return tag;
    }
}