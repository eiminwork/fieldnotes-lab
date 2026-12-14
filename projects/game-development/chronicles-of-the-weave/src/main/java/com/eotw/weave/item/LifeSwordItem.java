package com.eotw.weave.item;

import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tiers;

public class LifeSwordItem extends SwordItem {
    public LifeSwordItem(Properties properties) {
        super(Tiers.WOOD, 6, -2.4f, properties);
    }
}
