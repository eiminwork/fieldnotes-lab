package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;

import java.util.Map;

public class TomeItem extends MediumItem {
    public TomeItem(Properties properties) {
        super(properties.stacksTo(1), MediumType.TOME, Map.of(Atom.MIND, 0.2f, Atom.SPIRIT, 0.1f));
    }
}
