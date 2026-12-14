package com.eotw.weave.item;

import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tiers;

public class DeathSwordItem extends SwordItem {
    public DeathSwordItem(Properties properties) {
        super(Tiers.IRON, 7, -2.4f, properties);
    }
}
