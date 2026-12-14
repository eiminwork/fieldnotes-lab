package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Rarity;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;
import java.util.Map;
import java.util.Random;

public class ConsumableItem extends Item {
    private final int healAmount;
    private final int manaRestore;
    private final Map<Atom, Float> atomGain;
    private static final Random RANDOM = new Random();

    public ConsumableItem(Properties properties, int healAmount, int manaRestore, Map<Atom, Float> atomGain) {
        super(properties);
        this.healAmount = healAmount;
        this.manaRestore = manaRestore;
        this.atomGain = atomGain;
    }

    @Override
    public ItemStack finishUsingItem(ItemStack stack, Level level, LivingEntity livingEntity) {
        if (!level.isClientSide && livingEntity instanceof Player player) {
            if (healAmount > 0) {
                player.heal(healAmount);
            }
            if (manaRestore > 0) {
                // TODO: restore mana
            }
            for (Map.Entry<Atom, Float> entry : atomGain.entrySet()) {
                // TODO: gain atom fluency
            }
        }
        if (stack.isDamageableItem()) {
            stack.hurtAndBreak(1, livingEntity, (e) -> {});
        }
        return stack;
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        super.appendHoverText(stack, level, tooltip, flag);
        Rarity rarity = ItemNBT.readRarity(stack);
        tooltip.add(Component.literal(rarity.getColoredDisplay()));
        for (ItemAttribute attr : ItemNBT.readAttributes(stack)) {
            tooltip.add(attr.getTooltip());
        }
    }
}
