package com.eotw.weave.entity;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Composite;
import com.eotw.weave.core.SpellBehavior;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.magic.SpellEffectApplicator;
import com.eotw.weave.registry.EntityRegistry;
import net.minecraft.core.particles.DustParticleOptions;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.projectile.ThrowableProjectile;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.EntityHitResult;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import org.joml.Vector3f;

public class ProjectileSpellEntity extends ThrowableProjectile {
    private static final EntityDataAccessor<Integer> DATA_ATOM_COLOR = SynchedEntityData.defineId(ProjectileSpellEntity.class, EntityDataSerializers.INT);
    private static final EntityDataAccessor<Float> DATA_DAMAGE = SynchedEntityData.defineId(ProjectileSpellEntity.class, EntityDataSerializers.FLOAT);

    private SpellDNA dna;
    private float damage;
    private int bouncesRemaining = 3;
    private LivingEntity homingTarget;

    public ProjectileSpellEntity(EntityType<? extends ThrowableProjectile> entityType, Level level) {
        super(entityType, level);
    }

    public ProjectileSpellEntity(Level level, LivingEntity shooter, SpellDNA dna, float damage) {
        super(EntityRegistry.SPELL_PROJECTILE.get(), shooter, level);
        this.dna = dna;
        this.damage = damage;
        Atom dominant = dna.getAtoms().entrySet().stream()
                .max(java.util.Map.Entry.comparingByValue())
                .map(java.util.Map.Entry::getKey)
                .orElse(Atom.FIRE);
        this.entityData.set(DATA_ATOM_COLOR, dominant.getColorHex());
        this.entityData.set(DATA_DAMAGE, damage);

        if (SpellBehavior.fromString(dna.getBehavior()) == SpellBehavior.HOMING) {
            this.homingTarget = findNearestEnemy(shooter);
        }
        if (SpellBehavior.fromString(dna.getBehavior()) == SpellBehavior.LINGER) {
            this.setDeltaMovement(this.getDeltaMovement().scale(0.5));
        }
    }

    @Override
    protected void defineSynchedData() {
        this.entityData.define(DATA_ATOM_COLOR, Atom.FIRE.getColorHex());
        this.entityData.define(DATA_DAMAGE, 5.0f);
    }

    public int getAtomColor() {
        return this.entityData.get(DATA_ATOM_COLOR);
    }

    @Override
    public void tick() {
        super.tick();

        if (this.dna != null && SpellBehavior.fromString(this.dna.getBehavior()) == SpellBehavior.HOMING && homingTarget != null && homingTarget.isAlive()) {
            Vec3 toTarget = homingTarget.position().add(0, homingTarget.getEyeHeight() * 0.5, 0).subtract(this.position()).normalize();
            Vec3 motion = this.getDeltaMovement();
            Vec3 adjusted = motion.scale(0.75).add(toTarget.scale(0.25)).normalize().scale(motion.length());
            this.setDeltaMovement(adjusted);
        }

        if (this.level().isClientSide) {
            spawnTrailParticles();
        }

        if (this.tickCount > 200) {
            this.discard();
        }
    }

    private void spawnTrailParticles() {
        int color = getAtomColor();
        float r = ((color >> 16) & 0xFF) / 255f;
        float g = ((color >> 8) & 0xFF) / 255f;
        float b = (color & 0xFF) / 255f;
        this.level().addParticle(new DustParticleOptions(new Vector3f(r, g, b), 1.0f),
                this.getX(), this.getY(), this.getZ(), 0, 0, 0);
    }

    private LivingEntity findNearestEnemy(LivingEntity shooter) {
        return this.level().getEntitiesOfClass(LivingEntity.class, shooter.getBoundingBox().inflate(16),
                        e -> e != shooter && e.isAlive() && !e.isAlliedTo(shooter))
                .stream()
                .min(java.util.Comparator.comparingDouble(shooter::distanceToSqr))
                .orElse(null);
    }

    @Override
    protected void onHitEntity(EntityHitResult result) {
        super.onHitEntity(result);
        if (!this.level().isClientSide && result.getEntity() instanceof LivingEntity target) {
            float hitDamage = this.damage > 0 ? this.damage : this.entityData.get(DATA_DAMAGE);
            if (this.dna != null) {
                java.util.ArrayList<Composite> composites = new java.util.ArrayList<>();
                hitDamage = SpellEffectApplicator.applyHitEffects(target, this.dna, hitDamage, composites);
            }

            if (this.dna != null && SpellBehavior.fromString(this.dna.getBehavior()) == SpellBehavior.SPLIT) {
                spawnSplitProjectiles();
            } else {
                this.discard();
            }
        }
    }

    private void spawnSplitProjectiles() {
        if (!(this.getOwner() instanceof LivingEntity owner) || this.dna == null) return;
        float splitDamage = this.damage * 0.6f;
        for (int i = 0; i < 2; i++) {
            ProjectileSpellEntity split = new ProjectileSpellEntity(this.level(), owner, this.dna, splitDamage);
            split.shootFromRotation(owner, owner.getXRot() + (i == 0 ? -10 : 10), owner.getYRot(), 0, 1.2f, 0.5f);
            this.level().addFreshEntity(split);
        }
        this.discard();
    }

    @Override
    protected void onHit(HitResult result) {
        super.onHit(result);
        if (!this.level().isClientSide) {
            if (this.dna != null && SpellBehavior.fromString(this.dna.getBehavior()) == SpellBehavior.BOUNCE && bouncesRemaining > 0) {
                Vec3 motion = this.getDeltaMovement();
                if (result.getType() == HitResult.Type.BLOCK) {
                    this.setDeltaMovement(motion.x * -0.8, motion.y * -0.8, motion.z * -0.8);
                    bouncesRemaining--;
                } else {
                    this.discard();
                }
            } else if (result.getType() != HitResult.Type.ENTITY) {
                this.discard();
            }
        }
    }

    @Override
    protected float getGravity() {
        return SpellBehavior.fromString(this.dna != null ? this.dna.getBehavior() : "Direct") == SpellBehavior.LINGER ? 0.01f : 0.03f;
    }
}
