package com.eotw.weave.item;

import com.eotw.weave.core.Rarity;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;

public class MaterialItem extends Item {
    public MaterialItem(Properties properties) {
        super(properties);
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
