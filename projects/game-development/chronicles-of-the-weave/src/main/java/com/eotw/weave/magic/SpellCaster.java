package com.eotw.weave.magic;

import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.capability.ManaProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.*;
import com.eotw.weave.entity.ProjectileSpellEntity;
import com.eotw.weave.item.GrimoireItem;
import com.eotw.weave.item.WandItem;
import com.eotw.weave.item.MediumItem;
import com.eotw.weave.event.SpellCastEventHandler;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.CompositeDiscoveredS2CPacket;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public final class SpellCaster {
    private SpellCaster() {}

    public static void attemptCast(ServerPlayer player, InteractionHand hand, boolean minigameSuccess) {
        ItemStack stack = player.getItemInHand(hand);
        MediumType mediumType = getMediumType(player, stack);

        Optional<SpellDNA> selectedSpell = player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(g -> g.getSelectedSpell());

        if (selectedSpell.isEmpty() || selectedSpell.get().getAtoms().isEmpty()) {
            player.displayClientMessage(Component.literal("You have no spell selected. Open Grimoire (G) to prepare one."), true);
            return;
        }

        SpellDNA dna = selectedSpell.get();
        int effectiveCircle = getEffectiveCircle(player, dna);

        if (mediumType == MediumType.NONE && !canCastBareHanded(player)) {
            player.displayClientMessage(Component.literal("You lack the Aura strength to cast without a focus."), true);
            return;
        }

        MagicCircle circle = MagicCircle.fromLevel(effectiveCircle);

        // ---- MANA CHECK ----
        int spellCost = calculateManaCost(dna, circle);
        boolean hasMana = player.getCapability(ManaProvider.MANA)
                .map(m -> m.getCurrentMana() >= spellCost)
                .orElse(false);

        if (!hasMana) {
            player.displayClientMessage(Component.literal("§cNot enough mana! Need " + spellCost + " mana."), true);
            return;
        }

        if (!minigameSuccess) {
            // Minigame failed but we don't consume mana on first failure (lives system handles this)
            // Only deduct on final failure (lives = 0)
            applyFailurePenalty(player, dna);
            player.displayClientMessage(Component.translatable("weave.spell.failed"), true);
            return;
        }

        if (!meetsFluencyRequirement(player, dna, circle)) {
            player.displayClientMessage(Component.literal("Your fluency is not yet strong enough for this circle."), true);
            return;
        }

        float mediumMultiplier = getMediumMultiplier(mediumType, effectiveCircle);
        
        // ---- DEDUCT MANA ----
        player.getCapability(ManaProvider.MANA).ifPresent(m -> {
            m.consumeMana(spellCost);
            NetworkHandler.syncMana(player);
        });

        castSpell(player, dna, circle, mediumMultiplier);
        dna.addUsageXP(1);

        // Add tiny atom fluency for casting
        player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(atoms -> {
            for (Map.Entry<Atom, Float> entry : dna.getAtoms().entrySet()) {
                atoms.addFluency(entry.getKey(), 0.0005f);
            }
            NetworkHandler.syncAtomData(player);
        });

        // Add strain for casting (connects magic to aura)
        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
            aura.addStrain(2);
        });

        player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
            grimoire.updateSpell(dna);
            NetworkHandler.syncGrimoire(player);
        });

        SpellCastEventHandler.onSpellCast(player, dna, minigameSuccess, false);

        player.displayClientMessage(Component.translatable("weave.spell.woven"), true);
    }

    private static int calculateManaCost(SpellDNA dna, MagicCircle circle) {
        SpellForm form = SpellForm.fromString(dna.getForm());
        SpellBehavior behavior = SpellBehavior.fromString(dna.getBehavior());
        
        float baseCost = form.getBaseMana();
        float circleMultiplier = circle.getManaMultiplier();
        float behaviorMultiplier = behavior.getManaMultiplier();
        
        return Math.max(1, (int)(baseCost * circleMultiplier * behaviorMultiplier));
    }

    private static MediumType getMediumType(ServerPlayer player, ItemStack stack) {
        if (stack.isEmpty()) return MediumType.NONE;
        if (stack.getItem() instanceof GrimoireItem) return MediumType.GRIMOIRE;
        if (stack.getItem() instanceof WandItem) return MediumType.WAND;
        if (stack.getItem() instanceof MediumItem medium) {
            return medium.getMediumType();
        }
        return MediumType.NONE;
    }

    private static float getMediumMultiplier(MediumType medium, int circle) {
        return switch (medium) {
            case GRIMOIRE -> 1.0f;
            case WAND -> 1.15f;
            case NONE -> (circle <= 4) ? 0.70f : 0.50f;
            default -> 1.0f;
        };
    }

    private static boolean canCastBareHanded(ServerPlayer player) {
        return player.getCapability(PlayerAuraProvider.PLAYER_AURA)
                .map(aura -> aura.getRank().ordinal() >= AuraRank.BRONZE.ordinal())
                .orElse(false);
    }

    private static int getEffectiveCircle(ServerPlayer player, SpellDNA dna) {
        return player.getCapability(PlayerAtomProvider.PLAYER_ATOM)
                .map(atomData -> {
                    float maxFluency = 0f;
                    for (Map.Entry<Atom, Float> entry : dna.getAtoms().entrySet()) {
                        maxFluency = Math.max(maxFluency, atomData.getFluency(entry.getKey()));
                    }
                    for (int i = MagicCircle.values().length - 1; i >= 0; i--) {
                        if (maxFluency >= MagicCircle.values()[i].getFluencyRequired()) {
                            return i + 1;
                        }
                    }
                    return 1;
                })
                .orElse(1);
    }

    private static void applyFailurePenalty(ServerPlayer player, SpellDNA dna) {
        player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(atomData -> {
            Atom dominant = getDominantAtom(dna);
            if (dominant != null) {
                atomData.addFluency(dominant, -0.01f);
                NetworkHandler.syncAtomData(player);
            }
        });
    }

    private static boolean meetsFluencyRequirement(ServerPlayer player, SpellDNA dna, MagicCircle circle) {
        return player.getCapability(PlayerAtomProvider.PLAYER_ATOM)
                .map(atomData -> {
                    for (Map.Entry<Atom, Float> entry : dna.getAtoms().entrySet()) {
                        if (atomData.getFluency(entry.getKey()) >= circle.getFluencyRequired()) {
                            return true;
                        }
                    }
                    return false;
                })
                .orElse(false);
    }

    public static void castSpell(ServerPlayer player, SpellDNA dna, MagicCircle circle, float mediumMultiplier) {
        SpellForm form = SpellForm.fromString(dna.getForm());
        float baseDamage = 5.0f * form.getDamageMultiplier() * circle.getDamageMultiplier() * mediumMultiplier;

        Composite composite = findMatchingComposite(player, dna);
        if (composite != null) {
            baseDamage *= composite.getDamageMultiplier();
        }

        switch (form) {
            case PROJECTILE, BEAM, BURST -> spawnProjectile(player, dna, baseDamage);
            case ZONE, AURA -> spawnProjectile(player, dna, baseDamage * 0.6f);
            default -> spawnProjectile(player, dna, baseDamage);
        }
    }

    private static void spawnProjectile(ServerPlayer player, SpellDNA dna, float damage) {
        ProjectileSpellEntity projectile = new ProjectileSpellEntity(player.level(), player, dna, damage);
        projectile.shootFromRotation(player, player.getXRot(), player.getYRot(), 0.0F, 1.5F, 1.0F);
        player.level().addFreshEntity(projectile);
    }

    private static Composite findMatchingComposite(ServerPlayer player, SpellDNA dna) {
        List<Atom> highAtoms = new ArrayList<>();
        for (Map.Entry<Atom, Float> entry : dna.getAtoms().entrySet()) {
            if (entry.getValue() >= 0.6f) {
                highAtoms.add(entry.getKey());
            }
        }
        return player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(grimoire -> {
                    for (Composite composite : grimoire.getDiscoveredComposites()) {
                        if (highAtoms.containsAll(composite.getRequiredAtoms())) {
                            return composite;
                        }
                    }
                    return null;
                })
                .orElse(null);
    }

    public static Atom getDominantAtom(SpellDNA dna) {
        return dna.getAtoms().entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(Atom.FIRE);
    }

    public static void tryDiscoverComposite(ServerPlayer player, Composite composite) {
        player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
            if (grimoire.discoverComposite(composite)) {
                List<Atom> atoms = composite.getRequiredAtoms();
                Component message = Component.translatable("weave.composite.discovered",
                        atoms.get(0).getDisplayName(),
                        atoms.get(1).getDisplayName(),
                        composite.getDisplayName());
                player.sendSystemMessage(message);
                NetworkHandler.sendToPlayer(new CompositeDiscoveredS2CPacket(composite.name(), message.getString()), player);
                NetworkHandler.syncGrimoire(player);
            }
        });
    }
}