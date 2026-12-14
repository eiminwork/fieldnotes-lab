package com.eotw.weave.item;

import com.eotw.weave.core.SpellDNA;
import net.minecraft.network.chat.Component;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResultHolder;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import org.jetbrains.annotations.Nullable;

import java.util.List;

public class SpellItem extends Item {
    public SpellItem(Properties properties) {
        super(properties);
    }

    public static SpellDNA getDNA(ItemStack stack) {
        if (stack.hasTag() && stack.getTag().contains("SpellDNA")) {
            return SpellDNA.deserializeNBT(stack.getTag().getCompound("SpellDNA"));
        }
        return new SpellDNA();
    }

    public static void setDNA(ItemStack stack, SpellDNA dna) {
        stack.getOrCreateTag().put("SpellDNA", dna.serializeNBT());
    }

    @Override
    public InteractionResultHolder<ItemStack> use(Level level, Player player, InteractionHand hand) {
        ItemStack stack = player.getItemInHand(hand);
        if (level.isClientSide) {
            player.displayClientMessage(Component.literal("Press R to cast · G for Grimoire"), true);
        }
        return InteractionResultHolder.success(stack);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        SpellDNA dna = getDNA(stack);
        tooltip.add(Component.literal("Form: " + dna.getForm()));
        tooltip.add(Component.literal("Behavior: " + dna.getBehavior()));
        tooltip.add(Component.literal("Circle: " + dna.getCircle()));
        tooltip.add(Component.literal("Casts: " + dna.getUsageXP()));
    }
}
