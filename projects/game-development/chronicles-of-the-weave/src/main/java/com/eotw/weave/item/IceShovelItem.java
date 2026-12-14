package com.eotw.weave.item;

import net.minecraft.world.item.ShovelItem;
import net.minecraft.world.item.Tiers;

public class IceShovelItem extends ShovelItem {
    public IceShovelItem(Properties properties) {
        super(Tiers.IRON, 5, -3.0f, properties);
    }
}
