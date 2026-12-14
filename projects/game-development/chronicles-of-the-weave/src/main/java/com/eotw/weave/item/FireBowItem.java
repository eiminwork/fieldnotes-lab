package com.eotw.weave.item;

import net.minecraft.world.item.BowItem;
import net.minecraft.world.item.Item;

public class FireBowItem extends BowItem {
    public FireBowItem(Properties properties) {
        super(properties.stacksTo(1).durability(384));
    }
}
