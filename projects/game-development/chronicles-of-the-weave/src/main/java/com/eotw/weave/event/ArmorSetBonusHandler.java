package com.eotw.weave.event;

import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.core.Atom;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;

import java.util.function.Supplier;

/**
 * Handles armor set bonuses when players wear sets of magic armor.
 * Uses NBT-based element matching via the 'weave:element' tag on armor items.
 * Singleton pattern — no per-tick instantiation.
 */
public final class ArmorSetBonusHandler {

    private ArmorSetBonusHandler() {}

    /** NBT key for element type on armor items. */
    private static final String ELEMENT_TAG = "weave:element";

    // ── Tick Handler ──
    private static int tickCounter = 0;

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        Player player = event.player;
        if (player.level().isClientSide) return;

        tickCounter++;

        // Fire element
        int fireCount = countMatchingPieces(player, "fire");
        if (fireCount >= 4) { applyFireSet4(player); }
        else if (fireCount >= 2) { applyFireSet2(player); }

        // Ice element
        int iceCount = countMatchingPieces(player, "ice");
        if (iceCount >= 4) { applyIceSet4(player); }
        else if (iceCount >= 2) { applyIceSet2(player); }

        // Death element
        int deathCount = countMatchingPieces(player, "death");
        if (deathCount >= 4) { applyDeathSet4(player); }
        else if (deathCount >= 2) { applyDeathSet2(player); }

        // Life element
        int lifeCount = countMatchingPieces(player, "life");
        if (lifeCount >= 4) { applyLifeSet4(player); }
        else if (lifeCount >= 2) { applyLifeSet2(player); }

        // Knowledge element (MIND atom)
        int knowledgeCount = countMatchingPieces(player, "knowledge");
        if (knowledgeCount >= 4) { applyKnowledgeSet4(player); }
        else if (knowledgeCount >= 2) { applyKnowledgeSet2(player); }

        // Light element
        int lightCount = countMatchingPieces(player, "light");
        if (lightCount >= 4) { applyLightSet4(player); }
        else if (lightCount >= 2) { applyLightSet2(player); }
    }

    /**
     * Count matching armor pieces by reading the NBT 'weave:element' tag.
     * Falls back to item registry path matching for un-tagged items.
     */
    private static int countMatchingPieces(Player player, String element) {
        int count = 0;
        for (ItemStack stack : player.getArmorSlots()) {
            if (stack.getItem() instanceof ArmorItem) {
                // Check NBT tag first (reliable)
                CompoundTag tag = stack.getTag();
                if (tag != null && tag.contains(ELEMENT_TAG) && element.equals(tag.getString(ELEMENT_TAG))) {
                    count++;
                    continue;
                }
                // Fallback: check the item's registry path
                String path = stack.getItem().getDescriptionId().toLowerCase();
                if (path.contains(element)) {
                    count++;
                }
            }
        }
        return count;
    }

    // ── Per-element passive atom fluency (~1/sec, small) ──
    private static void addAtomFluency(Player player, Atom atom, float amount) {
        if (tickCounter % 20 == 0) { // Once per second
            player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                data.addFluency(atom, amount);
            });
        }
    }

    // ── FIRE SET ──
    private static void applyFireSet2(Player player) {
        player.addEffect(new MobEffectInstance(MobEffects.FIRE_RESISTANCE, 80, 0, false, false, true));
        addAtomFluency(player, Atom.FIRE, 0.001f);
    }

    private static void applyFireSet4(Player player) {
        applyFireSet2(player);
        if (tickCounter % 10 == 0) { // Every 0.5s, ignite nearby enemies
            player.level().getEntitiesOfClass(net.minecraft.world.entity.LivingEntity.class,
                player.getBoundingBox().inflate(3),
                e -> e != player && e.isAlive())
                .forEach(e -> e.setSecondsOnFire(2));
        }
    }

    // ── ICE SET ──
    private static void applyIceSet2(Player player) {
        player.removeEffect(MobEffects.MOVEMENT_SLOWDOWN); // Slowness immunity
        addAtomFluency(player, Atom.ICE, 0.001f);
    }

    private static void applyIceSet4(Player player) {
        applyIceSet2(player);
        if (tickCounter % 10 == 0) { // Slow attackers
            player.level().getEntitiesOfClass(net.minecraft.world.entity.LivingEntity.class,
                player.getBoundingBox().inflate(3),
                e -> e != player && e.isAlive())
                .forEach(e -> e.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 40, 1)));
        }
    }

    // ── DEATH SET ──
    private static void applyDeathSet2(Player player) {
        addAtomFluency(player, Atom.DEATH, 0.001f);
        // Wither Touch: handled in CombatEventHandler on hit
    }

    private static void applyDeathSet4(Player player) {
        applyDeathSet2(player);
        // Death's Shroud: 10% lifesteal (handled in CombatEventHandler)
    }

    // ── LIFE SET ──
    private static void applyLifeSet2(Player player) {
        player.addEffect(new MobEffectInstance(MobEffects.REGENERATION, 100, 0, false, false, true));
        addAtomFluency(player, Atom.LIFE, 0.001f);
    }

    private static void applyLifeSet4(Player player) {
        applyLifeSet2(player);
        if (tickCounter % 40 == 0) { // Every 2s, heal nearby allies
            player.level().getEntitiesOfClass(net.minecraft.world.entity.LivingEntity.class,
                player.getBoundingBox().inflate(10),
                e -> e != player && e.isAlive() && !e.isInvertedHealAndHarm())
                .forEach(e -> e.heal(1.0f));
        }
    }

    // ── KNOWLEDGE SET ──
    private static void applyKnowledgeSet2(Player player) {
        addAtomFluency(player, Atom.MIND, 0.001f);
    }

    private static void applyKnowledgeSet4(Player player) {
        applyKnowledgeSet2(player);
        // +10% spell damage (handled in SpellCaster)
    }

    // ── LIGHT SET ──
    private static void applyLightSet2(Player player) {
        player.addEffect(new MobEffectInstance(MobEffects.NIGHT_VISION, 300, 0, false, false, true));
        addAtomFluency(player, Atom.LIGHT, 0.001f);
    }

    private static void applyLightSet4(Player player) {
        applyLightSet2(player);
        if (tickCounter % 20 == 0) { // Blind nearby undead
            player.level().getEntitiesOfClass(net.minecraft.world.entity.LivingEntity.class,
                player.getBoundingBox().inflate(5),
                e -> e.isInvertedHealAndHarm())
                .forEach(e -> e.addEffect(new MobEffectInstance(MobEffects.BLINDNESS, 60, 0)));
        }
    }
}