package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.AuraRank;
import com.eotw.weave.core.AuraTechnique;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Handles aura technique execution and cooldowns.
 * Pressing the aura technique key triggers the currently selected technique.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class AuraTechniqueHandler {

    private static final Map<UUID, Long> techniqueCooldowns = new HashMap<>();
    private static final Map<UUID, AuraTechnique> activeTechniques = new HashMap<>();
    private static final Map<UUID, Integer> techniqueDurations = new HashMap<>();

    public static boolean executeTechnique(ServerPlayer player, AuraTechnique technique) {
        if (!canUseTechnique(player, technique)) return false;
        UUID uuid = player.getUUID();

        // Deduct aura cost
        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
            int newPool = aura.getCurrentPool() - technique.getAuraCost();
            aura.setCurrentPool(Math.max(0, newPool));
        });

        // Apply technique effect
        switch (technique) {
            case AURA_PULSE -> {
                AABB area = player.getBoundingBox().inflate(3);
                List<LivingEntity> targets = player.level().getEntitiesOfClass(LivingEntity.class, area, e -> e != player);
                for (LivingEntity t : targets) {
                    Vec3 push = t.position().subtract(player.position()).normalize().scale(2);
                    t.setDeltaMovement(push.x, 0.5, push.z);
                    t.hurt(player.damageSources().playerAttack(player), 2);
                }
                player.level().playSound(null, player.blockPosition(), SoundEvents.GENERIC_EXPLODE, SoundSource.PLAYERS, 0.5f, 1.0f);
            }
            case AURA_STEP -> {
                Vec3 look = player.getLookAngle();
                Vec3 dest = player.position().add(look.scale(5));
                player.teleportTo(dest.x, dest.y, dest.z);
                player.level().playSound(null, player.blockPosition(), SoundEvents.ENDERMAN_TELEPORT, SoundSource.PLAYERS, 0.5f, 1.0f);
            }
            case AURA_CLAP -> {
                AABB clapArea = player.getBoundingBox().inflate(2).expandTowards(player.getLookAngle().scale(2));
                List<LivingEntity> hit = player.level().getEntitiesOfClass(LivingEntity.class, clapArea, e -> e != player);
                for (LivingEntity t : hit) {
                    t.hurt(player.damageSources().playerAttack(player), 6);
                    t.knockback(1.5, player.getX() - t.getX(), player.getZ() - t.getZ());
                }
            }
            case AURA_SLAM -> {
                AABB slamArea = player.getBoundingBox().inflate(3);
                List<LivingEntity> slammed = player.level().getEntitiesOfClass(LivingEntity.class, slamArea, e -> e != player);
                for (LivingEntity t : slammed) {
                    t.hurt(player.damageSources().playerAttack(player), 8);
                    t.setDeltaMovement(0, 1.5, 0);
                }
            }
            case AURA_LEAP -> {
                Vec3 lookVec = player.getLookAngle();
                player.setDeltaMovement(lookVec.x * 2, 1.2, lookVec.z * 2);
                player.hurtMarked = true;
            }
            case AURA_BARRIER -> {
                player.addEffect(new MobEffectInstance(MobEffects.DAMAGE_RESISTANCE, 60, 2));
                player.addEffect(new MobEffectInstance(MobEffects.ABSORPTION, 60, 2));
            }
            case AURA_PULL -> {
                AABB pullArea = player.getBoundingBox().inflate(10);
                List<LivingEntity> pullable = player.level().getEntitiesOfClass(LivingEntity.class, pullArea, e -> e != player && e.isAlive());
                if (!pullable.isEmpty()) {
                    LivingEntity target = pullable.get(0);
                    Vec3 toPlayer = player.position().subtract(target.position()).normalize().scale(2);
                    target.setDeltaMovement(toPlayer.x, 0.5, toPlayer.z);
                }
            }
            case AURA_PROJECTION -> {
                AABB projArea = player.getBoundingBox().inflate(15);
                List<LivingEntity> targets = player.level().getEntitiesOfClass(LivingEntity.class, projArea, e -> e != player && !e.isAlliedTo(player));
                if (!targets.isEmpty()) {
                    LivingEntity t = targets.get(0);
                    t.hurt(player.damageSources().playerAttack(player), 12);
                    t.addEffect(new MobEffectInstance(MobEffects.GLOWING, 100, 0));
                }
            }
            case AURA_SPEED -> {
                player.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 100, 2));
                activeTechniques.put(uuid, technique);
                techniqueDurations.put(uuid, 100);
            }
            case AURA_NOVA -> {
                AABB novaArea = player.getBoundingBox().inflate(6);
                List<LivingEntity> novaTargets = player.level().getEntitiesOfClass(LivingEntity.class, novaArea, e -> e != player);
                for (LivingEntity t : novaTargets) {
                    t.hurt(player.damageSources().playerAttack(player), 15);
                    t.setSecondsOnFire(3);
                }
            }
            case AURA_GRASP -> {
                AABB graspArea = player.getBoundingBox().inflate(8);
                List<LivingEntity> graspable = player.level().getEntitiesOfClass(LivingEntity.class, graspArea, e -> e != player && e.isAlive());
                if (!graspable.isEmpty()) {
                    LivingEntity target = graspable.get(0);
                    target.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 60, 10));
                    target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 60, 5));
                }
            }
            case AURA_WINGS -> {
                player.addEffect(new MobEffectInstance(MobEffects.LEVITATION, 100, 1));
                player.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SPEED, 100, 1));
            }
            case AURA_STORM -> {
                AABB stormArea = player.getBoundingBox().inflate(8);
                List<LivingEntity> stormed = player.level().getEntitiesOfClass(LivingEntity.class, stormArea, e -> e != player);
                for (LivingEntity t : stormed) {
                    t.hurt(player.damageSources().playerAttack(player), 4);
                    t.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 20, 2));
                }
            }
        }

        techniqueCooldowns.put(uuid, System.currentTimeMillis() + 3000);
        return true;
    }

    private static boolean canUseTechnique(ServerPlayer player, AuraTechnique technique) {
        UUID uuid = player.getUUID();
        if (techniqueCooldowns.containsKey(uuid) && System.currentTimeMillis() < techniqueCooldowns.get(uuid)) {
            return false;
        }
        return player.getCapability(PlayerAuraProvider.PLAYER_AURA).map(aura -> {
            if (!aura.isAwakened()) return false;
            if (aura.getRank().ordinal() < technique.getRequiredRank().ordinal()) return false;
            if (aura.getCurrentPool() < technique.getAuraCost()) return false;
            return true;
        }).orElse(false);
    }

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        UUID uuid = player.getUUID();
        if (activeTechniques.containsKey(uuid)) {
            int remaining = techniqueDurations.getOrDefault(uuid, 0) - 1;
            if (remaining <= 0) {
                activeTechniques.remove(uuid);
                techniqueDurations.remove(uuid);
            } else {
                techniqueDurations.put(uuid, remaining);
                // Drain aura pool for continuous techniques
                player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                    int cost = activeTechniques.get(uuid).getAuraCost();
                    aura.setCurrentPool(Math.max(0, aura.getCurrentPool() - cost / 20));
                });
            }
        }
    }
}