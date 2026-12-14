package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.core.Atom;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.*;

/**
 * Phase 7: Weather system with 6 weather types and global Weave Fracture events.
 * Weather triggers when chunk atom thresholds are crossed.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class WeatherEventSystem {

    public enum WeatherType {
        NONE("Clear", 0, 0, null),
        EMPERSTORM("Emperstorm", 600, 1200, Atom.FIRE),
        GLACIAL_BLIZZARD("Glacial Blizzard", 600, 1200, Atom.ICE),
        THUNDER_RIFT("Thunder-Rift", 450, 900, Atom.THUNDER),
        VOID_ECLIPSE("Void-Eclipse", 300, 600, Atom.VOID),
        BLOOM_SHOWER("Bloom-Shower", 600, 1200, Atom.LIFE),
        CRYSTAL_SING("Crystal-Sing", 600, 1200, Atom.CRYSTAL);

        final String displayName;
        final int minDuration;
        final int maxDuration;
        final Atom primaryAtom;

        WeatherType(String displayName, int minDuration, int maxDuration, Atom primaryAtom) {
            this.displayName = displayName;
            this.minDuration = minDuration;
            this.maxDuration = maxDuration;
            this.primaryAtom = primaryAtom;
        }
    }

    private static final Map<UUID, WeatherType> activeWeather = new HashMap<>();
    private static final Map<UUID, Integer> weatherTimers = new HashMap<>();
    private static final Map<UUID, WeatherType> pendingWeather = new HashMap<>();
    private static final Random RANDOM = new Random();

    /** Track Weave Fracture cooldown (every 30 real days = 36000 ticks) */
    private static int fractureTimer = 0;
    private static boolean fractureActive = false;
    private static int fractureDuration = 0;

    public static void triggerWeather(ServerLevel level, WeatherType weather) {
        int duration = weather.minDuration + RANDOM.nextInt(weather.maxDuration - weather.minDuration);
        for (ServerPlayer player : level.players()) {
            activeWeather.put(player.getUUID(), weather);
            weatherTimers.put(player.getUUID(), duration);
            player.sendSystemMessage(Component.literal("§6✦ " + weather.displayName + " sweeps across the land!"));
        }
    }

    @SubscribeEvent
    public static void onWorldTick(TickEvent.LevelTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.level instanceof ServerLevel level)) return;
        if (event.level.dimension() != Level.OVERWORLD) return;

        // Weave Fracture timer
        fractureTimer++;
        if (fractureTimer >= 36000 && !fractureActive) { // ~30 real days
            fractureActive = true;
            fractureDuration = 1200;
            fractureTimer = 0;
            for (ServerPlayer player : level.players()) {
                player.sendSystemMessage(Component.literal("§d§l✦ THE WEAVE FRACTURES ✦"));
                player.sendSystemMessage(Component.literal("§5All atoms spike! Massive storms everywhere!"));
            }
        }

        if (fractureActive) {
            fractureDuration--;
            if (fractureDuration <= 0) {
                fractureActive = false;
                for (ServerPlayer player : level.players()) {
                    player.sendSystemMessage(Component.literal("§dThe Weave settles..."));
                }
            }
        }

        // Every 300 ticks (15s), check for weather triggers
        if (level.getGameTime() % 300 != 0) return;

        // Random weather chance every 15 seconds
        if (RANDOM.nextInt(100) < 3) { // 3% chance
            WeatherType[] weathers = {WeatherType.EMPERSTORM, WeatherType.GLACIAL_BLIZZARD, WeatherType.THUNDER_RIFT,
                    WeatherType.VOID_ECLIPSE, WeatherType.BLOOM_SHOWER, WeatherType.CRYSTAL_SING};
            WeatherType weather = weathers[RANDOM.nextInt(weathers.length)];
            triggerWeather(level, weather);
        }
    }

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;
        if (player.level().isClientSide) return;

        UUID uuid = player.getUUID();

        // Tick active weather duration
        if (activeWeather.containsKey(uuid)) {
            int remaining = weatherTimers.getOrDefault(uuid, 0) - 1;
            if (remaining <= 0) {
                activeWeather.remove(uuid);
                weatherTimers.remove(uuid);
                player.sendSystemMessage(Component.literal("§7The weather clears..."));
                return;
            }
            weatherTimers.put(uuid, remaining);

            // Apply weather effects every 2 seconds
            if (player.tickCount % 40 != 0) return;
            WeatherType weather = activeWeather.get(uuid);
            applyWeatherEffect(player, weather);
        }

        // Fracture effect: +10% all atom fluencies — handled in AtomTickHandler
        if (fractureActive && player.tickCount % 200 == 0) {
            player.sendSystemMessage(Component.literal("§5The Weave pulses with power..."));
        }
    }

    private static void applyWeatherEffect(ServerPlayer player, WeatherType weather) {
        AABB area = player.getBoundingBox().inflate(10);
        List<LivingEntity> nearby = player.level().getEntitiesOfClass(LivingEntity.class, area, e -> e != player);

        for (LivingEntity entity : nearby) {
            if (entity == player) continue;
            switch (weather) {
                case EMPERSTORM -> entity.setSecondsOnFire(5);
                case GLACIAL_BLIZZARD -> {
                    entity.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 60, 2));
                }
                case THUNDER_RIFT -> {
                    entity.hurt(player.damageSources().lightningBolt(), 5);
                    player.getCapability(com.eotw.weave.capability.ManaProvider.MANA).ifPresent(m -> m.addMana(10));
                }
                case VOID_ECLIPSE -> {
                    entity.hurt(player.damageSources().magic(), 1);
                }
                case BLOOM_SHOWER -> {
                    if (entity.getHealth() < entity.getMaxHealth()) {
                        entity.heal(1);
                    }
                }
                case CRYSTAL_SING -> {
                    // +50% mining speed handled elsewhere
                }
            }
        }

        // Player-only effects
        switch (weather) {
            case THUNDER_RIFT -> {
                player.getCapability(com.eotw.weave.capability.ManaProvider.MANA).ifPresent(m -> m.addMana(5));
            }
            case BLOOM_SHOWER -> {
                player.heal(1);
            }
            case VOID_ECLIPSE -> {
                player.hurt(player.damageSources().magic(), 0.5f);
            }
        }
    }

    public static boolean isFractureActive() { return fractureActive; }
    public static WeatherType getActiveWeather(ServerPlayer player) {
        return activeWeather.getOrDefault(player.getUUID(), WeatherType.NONE);
    }
}