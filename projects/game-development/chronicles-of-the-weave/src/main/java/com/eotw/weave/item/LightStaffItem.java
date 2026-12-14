package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tier;
import net.minecraft.world.item.Tiers;

public class LightStaffItem extends SwordItem {
    public LightStaffItem(Properties properties) {
        super(Tiers.WOOD, 5, -2.4f, properties);
    }
}
