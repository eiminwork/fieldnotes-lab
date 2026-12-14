package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;
import net.minecraft.world.item.Item;

import java.util.Map;

public class CrystalItem extends MediumItem {
    public CrystalItem(Properties properties) {
        super(properties.stacksTo(16), MediumType.CRYSTAL, Map.of(Atom.CRYSTAL, 0.3f, Atom.MIND, 0.1f));
    }
}
