package com.eotw.weave.item;

import net.minecraft.world.item.PickaxeItem;
import net.minecraft.world.item.Tiers;

public class FirePickaxeItem extends PickaxeItem {
    public FirePickaxeItem(Properties properties) {
        super(Tiers.IRON, 4, -2.8f, properties);
    }
}
