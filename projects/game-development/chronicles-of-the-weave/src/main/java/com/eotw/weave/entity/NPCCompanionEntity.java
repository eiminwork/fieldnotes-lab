package com.eotw.weave.entity;

import com.eotw.weave.capability.CompanionData;
import com.eotw.weave.core.Atom;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.ai.attributes.AttributeSupplier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.*;
import net.minecraft.world.entity.ai.goal.target.HurtByTargetGoal;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.Level;
import org.jetbrains.annotations.Nullable;

import java.util.UUID;

/**
 * NPC Companion Entity — follows player, fights, learns spells, has personality.
 * Spawns in villages, camps, dungeons with a Destiny Quest.
 */
public class NPCCompanionEntity extends PathfinderMob {
    private UUID ownerUUID;
    private CompanionData data = new CompanionData();
    private int boundTicks = 0;
    private int followDistance = 5;

    public NPCCompanionEntity(EntityType<? extends PathfinderMob> type, Level level) {
        super(type, level);
    }

    @Override
    protected void registerGoals() {
        this.goalSelector.addGoal(0, new FloatGoal(this));
        this.goalSelector.addGoal(1, new MeleeAttackGoal(this, 1.0D, true));
        this.goalSelector.addGoal(2, new LookAtPlayerGoal(this, Player.class, 8.0F));
        this.goalSelector.addGoal(3, new WaterAvoidingRandomStrollGoal(this, 0.8D));
        this.goalSelector.addGoal(4, new RandomLookAroundGoal(this));

        this.targetSelector.addGoal(1, new HurtByTargetGoal(this));
        this.targetSelector.addGoal(2, new NearestAttackableTargetGoal<>(this, Mob.class, true));
    }

    public static AttributeSupplier.Builder createAttributes() {
        return Mob.createMobAttributes()
                .add(Attributes.MAX_HEALTH, 40.0D)
                .add(Attributes.FOLLOW_RANGE, 20.0D)
                .add(Attributes.MOVEMENT_SPEED, 0.25D)
                .add(Attributes.ATTACK_DAMAGE, 4.0D)
                .add(Attributes.ARMOR, 4.0D)
                .add(Attributes.ARMOR_TOUGHNESS, 1.0D);
    }

    @Override
    public void tick() {
        super.tick();

        if (!level().isClientSide && ownerUUID != null) {
            Player owner = level().getPlayerByUUID(ownerUUID);
            if (owner != null) {
                // Follow behavior based on command state
                int cmdState = data.getCommandState();
                if (cmdState == 0) { // FOLLOW
                    double dist = distanceToSqr(owner);
                    if (dist > followDistance * followDistance * 4) {
                        getNavigation().moveTo(owner, 1.0D);
                    }
                } else if (cmdState == 2) { // ATTACK
                    if (getTarget() == null || !getTarget().isAlive()) {
                        // Find nearest hostile mob
                        var nearby = level().getEntitiesOfClass(Mob.class, getBoundingBox().inflate(16),
                                e -> e instanceof Monster && e.isAlive());
                        if (!nearby.isEmpty()) {
                            Mob nearest = nearby.get(0);
                            double bestDist = distanceToSqr(nearest);
                            for (Mob mob : nearby) {
                                double d = distanceToSqr(mob);
                                if (d < bestDist) {
                                    bestDist = d;
                                    nearest = mob;
                                }
                            }
                            setTarget(nearest);
                        }
                    }
                }

                // Bond increase per minute near owner
                boundTicks++;
                if (boundTicks >= 1200) { // ~1 minute
                    data.addBond(1);
                    boundTicks = 0;
                }

                // Skill leveling
                if (tickCount % 100 == 0 && random.nextFloat() < 0.01f) {
                    data.addEvoPoints(1);
                }

                // Talent rank promotion checks
                checkTalentPromotion();
            }
        }
    }

    private void checkTalentPromotion() {
        int rank = data.getTalentRank();
        if (rank == 0 && data.getDaysSurvived() >= 10) {
            data.promoteTalentRank();
        } else if (rank == 1 && (data.getKills() >= 50 || data.getSpellsCast() >= 100)) {
            data.promoteTalentRank();
            // Auto-assign class on promotion to Heroic
            if (data.getClassType() == -1) {
                data.setClassType(random.nextInt(4));
            }
        } else if (rank == 2) {
            // Survive boss fight without dying promotes to Mythic
            // (checked in external handler)
        }
    }

    @Override
    public boolean hurt(DamageSource source, float amount) {
        // Damage reduction based on talent rank
        float reduction = 1.0f;
        if (data.getTalentRank() >= 2) reduction = 0.8f;
        if (data.getTalentRank() >= 3) reduction = 0.65f;
        if (data.getTalentRank() >= 4) reduction = 0.5f;

        boolean result = super.hurt(source, amount * reduction);
        if (result) {
            data.damage((int) amount);
            // Check for death's door
            if (data.getCurrentHp() <= 0) {
                onCompanionDeath();
            }
        }
        return result;
    }

    @Override
    public boolean doHurtTarget(Entity target) {
        float baseDmg = (float) getAttributeValue(Attributes.ATTACK_DAMAGE);
        float totalDmg = baseDmg * data.getDamageBonus();

        // Class-specific bonuses
        if (data.getClassType() == 0) totalDmg *= 1.3f; // Vanguard
        if (data.getClassType() == 3) totalDmg *= 1.2f; // Skirmisher

        boolean hit = target.hurt(this.damageSources().mobAttack(this), totalDmg);
        if (hit) {
            data.addKill();
            if (target instanceof LivingEntity && !target.isAlive()) {
                // Heal a bit on kill
                data.heal(2);
            }
        }
        return hit;
    }

    private void onCompanionDeath() {
        if (!level().isClientSide && level() instanceof ServerLevel serverLevel) {
            // Check if bond > 500 → ghost appears at death location
            if (data.getBond() > 500) {
                // Visual-only handled via client particle effects
            }

            // Drop Tattered Soulbound Tome
            var tomeStack = new net.minecraft.world.item.ItemStack(Items.ENCHANTED_BOOK);
            tomeStack.setHoverName(Component.literal("§8Tattered Soulbound Tome — " + data.getName()));
            spawnAtLocation(tomeStack);

            // Remove the entity after death animation
            this.discard();
        }
    }

    @Override
    public InteractionResult mobInteract(Player player, InteractionHand hand) {
        if (!level().isClientSide && ownerUUID != null && ownerUUID.equals(player.getUUID())) {
            // Cycle commands: FOLLOW → WAIT → ATTACK
            if (player.isShiftKeyDown() && hand == InteractionHand.MAIN_HAND) {
                int newCmd = (data.getCommandState() + 1) % 3;
                data.setCommandState(newCmd);
                String cmdName = switch (newCmd) {
                    case 0 -> "§a[FOLLOW]";
                    case 1 -> "§e[WAIT]";
                    case 2 -> "§c[ATTACK]";
                    default -> "§7[UNKNOWN]";
                };
                player.sendSystemMessage(Component.literal(data.getName() + " → " + cmdName));
                return InteractionResult.SUCCESS;
            }
        }
        return InteractionResult.PASS;
    }

    @Override
    public Component getName() {
        return Component.literal(data.getName());
    }

    // --- Ownership ---

    public UUID getOwnerUUID() { return ownerUUID; }
    public void setOwner(Player player) {
        this.ownerUUID = player.getUUID();
        data.setCompanionId(UUID.randomUUID());
        data.setName("Companion-" + random.nextInt(1000));
    }

    public CompanionData getCompanionData() { return data; }
    public void setCompanionData(CompanionData d) { this.data = d; }

    @Override
    public void addAdditionalSaveData(CompoundTag tag) {
        super.addAdditionalSaveData(tag);
        if (ownerUUID != null) tag.putUUID("Owner", ownerUUID);
        tag.put("CompanionData", data.serializeNBT());
    }

    @Override
    public void readAdditionalSaveData(CompoundTag tag) {
        super.readAdditionalSaveData(tag);
        if (tag.hasUUID("Owner")) ownerUUID = tag.getUUID("Owner");
        if (tag.contains("CompanionData")) data.deserializeNBT(tag.getCompound("CompanionData"));
    }

    @Override
    @Nullable
    public LivingEntity getControllingPassenger() {
        return null;
    }
}