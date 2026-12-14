package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Rarity;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.*;
import net.minecraft.world.item.crafting.Ingredient;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;
import java.util.Map;

public class WeaponItem extends SwordItem {
    private final Map<Atom, Float> atomScaling;

    public WeaponItem(Tier tier, int attackDamage, float attackSpeed, Properties properties, Map<Atom, Float> atomScaling) {
        super(tier, attackDamage, attackSpeed, properties);
        this.atomScaling = atomScaling;
    }

    public WeaponItem(Tier tier, int attackDamage, float attackSpeed, Properties properties) {
        this(tier, attackDamage, attackSpeed, properties, Map.of());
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
