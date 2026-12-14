package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;
import net.minecraft.world.item.Item;

import java.util.Map;

public class WandItem extends MediumItem {
    public WandItem(Properties properties) {
        super(properties.stacksTo(1), MediumType.WAND, Map.of(Atom.AIR, 0.05f, Atom.SPACE, 0.05f));
    }
}
