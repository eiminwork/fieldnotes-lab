package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;

import java.util.Map;

public class OrbItem extends MediumItem {
    public OrbItem(Properties properties) {
        super(properties.stacksTo(1), MediumType.ORB, Map.of(Atom.WATER, 0.1f, Atom.THUNDER, 0.1f));
    }
}
