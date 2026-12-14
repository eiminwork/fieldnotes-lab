package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;
import net.minecraft.world.item.Item;

import java.util.Map;

public class BloodstoneItem extends MediumItem {
    public BloodstoneItem(Properties properties) {
        super(properties.stacksTo(16), MediumType.BLOODSTONE, Map.of(Atom.BLOOD, 0.3f, Atom.DEATH, 0.15f));
    }
}
