package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tier;
import net.minecraft.world.item.Tiers;

public class LightningHammerItem extends SwordItem {
    public LightningHammerItem(Properties properties) {
        super(Tiers.WOOD, 8, -3.2f, properties);
    }
}
