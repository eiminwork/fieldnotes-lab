package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tier;
import net.minecraft.world.item.Tiers;

public class DeathStaffItem extends SwordItem {
    public DeathStaffItem(Properties properties) {
        super(Tiers.WOOD, 5, -2.4f, properties);
    }
}
