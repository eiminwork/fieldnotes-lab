package com.eotw.weave.magic;

import com.eotw.weave.WeaveMod;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.LivingDeathEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Phase 3: Martial Arts — Weapon Mastery tracking + combo meter + finisher system.
 * Tracks mastery per weapon type (0-200%), builds combo meter on hit, spends on finishers.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class WeaponMasterySystem {

    private static final Map<UUID, Map<String, Float>> weaponMastery = new HashMap<>();
    private static final Map<UUID, Float> comboMeters = new HashMap<>();
    private static final Map<UUID, Long> lastHitTime = new HashMap<>();

    private static final float COMBO_DECAY = 2.0f; // -2% per second
    private static final int COMBO_TIMEOUT = 60; // Reset after 3 seconds without hit

    public static String getWeaponType(ItemStack stack) {
        if (stack.isEmpty()) return "fist";
        String id = ForgeRegistries.ITEMS.getKey(stack.getItem()).getPath();
        if (id.contains("sword")) return "sword";
        if (id.contains("axe")) return "axe";
        if (id.contains("bow")) return "bow";
        if (id.contains("staff")) return "staff";
        if (id.contains("hammer")) return "hammer";
        if (id.contains("shovel")) return "dagger";
        return "sword"; // default
    }

    public static float getMastery(ServerPlayer player, String weaponType) {
        return weaponMastery.getOrDefault(player.getUUID(), new HashMap<>()).getOrDefault(weaponType, 0f);
    }

    public static float getComboMeter(ServerPlayer player) {
        return comboMeters.getOrDefault(player.getUUID(), 0f);
    }

    /** Called when a player hits an entity with a weapon */
    public static void onWeaponHit(ServerPlayer player, ItemStack weapon, float damage) {
        UUID uuid = player.getUUID();
        String type = getWeaponType(weapon);

        // Add mastery (+0.5% per hit, +2% on boss kills handled in onKill)
        Map<String, Float> masteries = weaponMastery.computeIfAbsent(uuid, k -> new HashMap<>());
        float current = masteries.getOrDefault(type, 0f);
        masteries.put(type, Math.min(200, current + 0.5f));

        // Build combo meter (+4% per hit)
        float combo = comboMeters.getOrDefault(uuid, 0f);
        comboMeters.put(uuid, Math.min(100, combo + 4));
        lastHitTime.put(uuid, System.currentTimeMillis());
    }

    /** Called to execute a finisher — spends combo meter for bonus damage */
    public static float executeFinisher(ServerPlayer player, ItemStack weapon, String finisherType) {
        UUID uuid = player.getUUID();
        float combo = comboMeters.getOrDefault(uuid, 0f);
        if (combo < 20) return 0; // Need at least 20% meter

        float cost = switch (finisherType) {
            case "crescent" -> 30;
            case "piercing" -> 40;
            case "ground_breaker" -> 50;
            case "phoenix" -> 35;
            case "shadow_chain" -> 60;
            case "blade_barrier" -> 45;
            case "mortal_strike" -> 100;
            default -> 30;
        };

        if (combo < cost) return 0;
        comboMeters.put(uuid, combo - cost);

        float multiplier = switch (finisherType) {
            case "crescent" -> 2.0f;
            case "piercing" -> 2.5f;
            case "ground_breaker" -> 2.0f;
            case "phoenix" -> 2.3f;
            case "shadow_chain" -> 3.0f;
            case "mortal_strike" -> 4.0f;
            default -> 1.5f;
        };

        // Saintly Art bonus at 200% mastery
        String type = getWeaponType(weapon);
        float mastery = getMastery(player, type);
        if (mastery >= 200) {
            multiplier *= 1.5f;
        }

        return multiplier;
    }

    @SubscribeEvent
    public static void onEntityKill(LivingDeathEvent event) {
        if (event.getSource().getEntity() instanceof ServerPlayer player) {
            ItemStack weapon = player.getMainHandItem();
            String type = getWeaponType(weapon);
            UUID uuid = player.getUUID();

            // +2% mastery per kill
            Map<String, Float> masteries = weaponMastery.computeIfAbsent(uuid, k -> new HashMap<>());
            float current = masteries.getOrDefault(type, 0f);
            masteries.put(type, Math.min(200, current + 2f));
        }
    }

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        UUID uuid = player.getUUID();
        float combo = comboMeters.getOrDefault(uuid, 0f);
        if (combo <= 0) return;

        // Decay combo meter over time
        long lastHit = lastHitTime.getOrDefault(uuid, 0L);
        long elapsed = System.currentTimeMillis() - lastHit;

        if (elapsed > COMBO_TIMEOUT * 50) {
            comboMeters.put(uuid, 0f); // Reset on timeout
        } else if (player.tickCount % 20 == 0) {
            comboMeters.put(uuid, Math.max(0, combo - COMBO_DECAY));
        }
    }
}