package com.eotw.weave.magic;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Composite;
import com.eotw.weave.core.SpellDNA;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.phys.AABB;

import java.util.List;
import java.util.Map;

/**
 * Applies composite bonus effects and atom→effect auto-tagging when a spell hits an entity.
 * Called from ProjectileSpellEntity.onHit().
 */
public final class SpellEffectApplicator {
    private SpellEffectApplicator() {}

    /**
     * Apply all effects from a spell hit. Called from projectile/beam/burst on impact.
     * @param target The entity hit
     * @param dna The spell's DNA (atoms + form + behavior)
     * @param baseDamage The calculated damage before effects
     * @param composites List of composites that are active in this spell
     * @return The modified damage after all effects
     */
    public static float applyHitEffects(LivingEntity target, SpellDNA dna, float baseDamage, List<Composite> composites) {
        float finalDamage = baseDamage;
        Map<Atom, Float> atoms = dna.getAtoms();

        // ── Step 1: Atom→Effect Auto-Tagging ──
        for (Map.Entry<Atom, Float> entry : atoms.entrySet()) {
            if (entry.getValue() >= 0.3f) {
                finalDamage = applyAtomEffect(target, entry.getKey(), entry.getValue(), finalDamage);
            }
        }

        // ── Step 2: Composite Bonus Effects ──
        for (Composite composite : composites) {
            finalDamage = applyCompositeEffect(target, composite, finalDamage);
        }

        return finalDamage;
    }

    /**
     * Auto-tagging: atoms above 30% in a spell add rider effects.
     */
    private static float applyAtomEffect(LivingEntity target, Atom atom, float fluency, float damage) {
        return switch (atom) {
            case FIRE -> {
                target.setSecondsOnFire((int)(fluency * 10));
                yield damage;
            }
            case ICE -> {
                float slowAmount = fluency * 0.4f; // 12%-40% slow
                target.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, (int)(fluency * 100), (int)(slowAmount * 3)));
                yield damage;
            }
            case POISON -> {
                target.addEffect(new MobEffectInstance(MobEffects.POISON, (int)(fluency * 80), (int)(fluency * 2)));
                yield damage;
            }
            case DEATH -> {
                target.addEffect(new MobEffectInstance(MobEffects.WITHER, (int)(fluency * 60), (int)(fluency)));
                yield damage;
            }
            case SHADOW -> {
                target.addEffect(new MobEffectInstance(MobEffects.BLINDNESS, (int)(fluency * 40), 0));
                yield damage;
            }
            case THUNDER -> {
                // Chain lightning: weakens nearby enemies
                AABB area = target.getBoundingBox().inflate(fluency * 5);
                List<LivingEntity> nearby = target.level().getEntitiesOfClass(LivingEntity.class, area,
                        e -> e != target && e.distanceToSqr(target) < 25);
                for (LivingEntity other : nearby) {
                    other.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, (int)(fluency * 40), 0));
                }
                yield damage * 1.1f;
            }
            case BLOOD -> {
                // Lifesteal: handled in the caller (ProjectileSpellEntity)
                yield damage * 1.15f; // +15% damage converted to healing
            }
            case VOID -> {
                target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, (int)(fluency * 60), (int)(fluency)));
                yield damage * 1.1f; // +10% void damage
            }
            case AIR -> {
                // Knockback — handled by projectile physics
                yield damage;
            }
            case EARTH -> {
                target.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 40, 4)); // Heavy stun
                yield damage * 1.05f;
            }
            case LIGHT -> {
                target.addEffect(new MobEffectInstance(MobEffects.GLOWING, 200, 0));
                yield damage;
            }
            case RADIANT -> {
                target.addEffect(new MobEffectInstance(MobEffects.BLINDNESS, 30, 0));
                if (target.isInvertedHealAndHarm()) damage *= 1.5f; // +50% vs undead
                yield damage;
            }
            case WATER -> {
                if (target.isOnFire()) target.clearFire();
                yield damage;
            }
            case METAL -> {
                // Armor penetration: +20% damage against armored targets
                yield damage * 1.2f;
            }
            default -> damage;
        };
    }

    /**
     * Apply a discovered composite's bonus effect.
     */
    private static float applyCompositeEffect(LivingEntity target, Composite composite, float damage) {
        List<Atom> requiredAtoms = composite.getRequiredAtoms();
        float multiplier = composite.getDamageMultiplier();

        // Apply the multiplier
        float modifiedDamage = damage * multiplier;

        // Additional status effects per composite
        String name = composite.name().toLowerCase();
        if (name.contains("fire") || name.contains("ember") || name.contains("wildflame")) {
            target.setSecondsOnFire(8);
        }
        if (name.contains("ice") || name.contains("glacial") || name.contains("frost")) {
            target.addEffect(new MobEffectInstance(MobEffects.MOVEMENT_SLOWDOWN, 120, 3));
        }
        if (name.contains("poison") || name.contains("necrotic") || name.contains("decay")) {
            target.addEffect(new MobEffectInstance(MobEffects.POISON, 100, 2));
        }
        if (name.contains("void") || name.contains("shadow") || name.contains("soul")) {
            target.addEffect(new MobEffectInstance(MobEffects.WITHER, 80, 1));
        }
        if (name.contains("thunder") || name.contains("storm") || name.contains("lightning")) {
            target.addEffect(new MobEffectInstance(MobEffects.WEAKNESS, 60, 1));
        }

        return modifiedDamage;
    }
}