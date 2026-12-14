package com.eotw.weave.item;

import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tiers;

public class LightSwordItem extends SwordItem {
    public LightSwordItem(Properties properties) {
        super(Tiers.WOOD, 6, -2.4f, properties);
    }
}
