package com.eotw.weave.world;

import com.eotw.weave.core.Atom;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.AABB;

import java.util.List;

/**
 * Weather System — 6 weather types triggered by chunk atom concentrations.
 * Each weather type has unique gameplay effects.
 * Runs on server world tick.
 */
public class WeatherSystem {
    public enum WeatherType {
        NONE("Clear", 0),
        EMPERSTORM("Emberstorm", 0xFF4400),       // FIRE > 70%
        GLACIAL_BLIZZARD("Glacial Blizzard", 0x44CCFF), // ICE > 70%
        THUNDER_RIFT("Thunder-Rift", 0xFFDD00),    // THUNDER > 60% + AIR > 50%
        VOID_ECLIPSE("Void Eclipse", 0x440044),    // VOID > 60% + SHADOW > 50%
        BLOOM_SHOWER("Bloom-Shower", 0x44FF44),    // LIFE+SPIRIT > 60%
        CRYSTAL_SING("Crystal-Sing", 0x88FFFF);    // CRYSTAL+EARTH > 60%

        final String displayName;
        final int color;

        WeatherType(String name, int color) { this.displayName = name; this.color = color; }
        public String getDisplayName() { return displayName; }
    }

    /** Determine weather for a chunk based on its dominant atoms. Called from world tick. */
    public static WeatherType determineWeather(ChunkAtomData chunkData) {
        float fire = chunkData.getConcentration(Atom.FIRE);
        float ice = chunkData.getConcentration(Atom.ICE);
        float thunder = chunkData.getConcentration(Atom.THUNDER);
        float air = chunkData.getConcentration(Atom.AIR);
        float voidA = chunkData.getConcentration(Atom.VOID);
        float shadow = chunkData.getConcentration(Atom.SHADOW);
        float life = chunkData.getConcentration(Atom.LIFE);
        float spirit = chunkData.getConcentration(Atom.SPIRIT);
        float crystal = chunkData.getConcentration(Atom.CRYSTAL);
        float earth = chunkData.getConcentration(Atom.EARTH);

        if (fire > 70) return WeatherType.EMPERSTORM;
        if (ice > 70) return WeatherType.GLACIAL_BLIZZARD;
        if (thunder > 60 && air > 50) return WeatherType.THUNDER_RIFT;
        if (voidA > 60 && shadow > 50) return WeatherType.VOID_ECLIPSE;
        if (life + spirit > 60) return WeatherType.BLOOM_SHOWER;
        if (crystal + earth > 60) return WeatherType.CRYSTAL_SING;
        return WeatherType.NONE;
    }

    /** Apply weather effects to a player in the affected chunk. Called each tick. */
    public static void applyWeatherEffects(Player player, WeatherType weather) {
        if (player.level().isClientSide) return;

        switch (weather) {
            case EMPERSTORM -> {
                // Fire spells cost 30% less mana
                player.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 40, 0, false, false, true));
            }
            case GLACIAL_BLIZZARD -> {
                // -20% speed, ice damage +50%
                player.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 40, 1, false, false, true));
            }
            case THUNDER_RIFT -> {
                // Lightning strikes grant +10 mana per hit (handled elsewhere)
                // Add speed boost
                player.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 40, 0, false, false, true));
            }
            case VOID_ECLIPSE -> {
                // -1 HP/2s drain, +70% void damage
                if (player.tickCount % 40 == 0) {
                    player.hurt(player.damageSources().magic(), 1.0f);
                }
            }
            case BLOOM_SHOWER -> {
                // Healing doubled, undead take damage
                player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 60, 0, false, false, true));
            }
            case CRYSTAL_SING -> {
                // +50% mining speed = haste effect
                player.addEffect(new MobEffectInstance(MobEffects.DIG_SPEED, 40, 1, false, false, true));
            }
            default -> {}
        }
    }

    /** Server tick handler — called from WorldTickEvent. Ticks weather every 20 ticks. */
    public static void tickWeather(ServerLevel level, ChunkAtomData chunkData, int chunkX, int chunkZ) {
        if (level.getGameTime() % 20 != 0) return; // Once per second

        WeatherType weather = determineWeather(chunkData);

        // Apply to all players in this chunk
        AABB chunkBounds = new AABB(chunkX * 16, 0, chunkZ * 16, chunkX * 16 + 16, 256, chunkZ * 16 + 16);
        List<Player> players = level.getEntitiesOfClass(Player.class, chunkBounds);

        for (Player player : players) {
            applyWeatherEffects(player, weather);
        }
    }
}