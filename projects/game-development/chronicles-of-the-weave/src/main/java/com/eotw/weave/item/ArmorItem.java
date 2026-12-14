package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Rarity;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ArmorMaterial;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;
import java.util.Map;

public class ArmorItem extends net.minecraft.world.item.ArmorItem {
    private final Map<Atom, Float> atomScaling;

    public ArmorItem(ArmorMaterial material, Type type, Properties properties, Map<Atom, Float> atomScaling) {
        super(material, type, properties);
        this.atomScaling = atomScaling;
    }

    public ArmorItem(ArmorMaterial material, Type type, Properties properties) {
        this(material, type, properties, Map.of());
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

    // Remove invalid @Override
}