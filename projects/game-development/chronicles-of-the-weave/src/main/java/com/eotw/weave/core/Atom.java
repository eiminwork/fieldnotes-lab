package com.eotw.weave.core;

import java.util.Arrays;
import java.util.List;

public enum Atom {
    FIRE("Fire", 0xFF4500, "Water", "Ice"),
    WATER("Water", 0x1E90FF, "Fire"),
    EARTH("Earth", 0x8B4513),
    AIR("Air", 0xF0F8FF),
    LIGHT("Light", 0xFFFFE0, "Shadow", "Void"),
    SHADOW("Shadow", 0x2F4F4F, "Light", "Radiant"),
    LIFE("Life", 0x32CD32, "Death"),
    DEATH("Death", 0x696969, "Life"),
    WOOD("Wood", 0x228B22),
    THUNDER("Thunder", 0xFFD700),
    BLOOD("Blood", 0x8B0000),
    VOID("Void", 0x4B0082, "Spirit", "Light", "Life"),
    ORDER("Order", 0xD3D3D3, "Chaos"),
    CHAOS("Chaos", 0x800080, "Order"),
    TIME("Time", 0x00CED1),
    SPACE("Space", 0x483D8B),
    MIND("Mind", 0xDA70D6),
    BODY("Body", 0xCD853F),
    SPIRIT("Spirit", 0xE6E6FA, "Void"),
    METAL("Metal", 0xB0C4DE),
    ICE("Ice", 0x00FFFF, "Fire"),
    POISON("Poison", 0x9400D3, "Life"),
    CRYSTAL("Crystal", 0xE0FFFF),
    RADIANT("Radiant", 0xFFFAF0, "Shadow");

    private final String displayName;
    private final int colorHex;
    private final List<String> opposingAtoms;

    Atom(String displayName, int colorHex, String... opposingAtoms) {
        this.displayName = displayName;
        this.colorHex = colorHex;
        this.opposingAtoms = Arrays.asList(opposingAtoms);
    }

    public String getDisplayName() {
        return displayName;
    }

    public int getColorHex() {
        return colorHex;
    }

    public List<String> getOpposingAtoms() {
        return opposingAtoms;
    }

    public static Atom fromString(String name) {
        for (Atom atom : values()) {
            if (atom.name().equalsIgnoreCase(name) || atom.displayName.equalsIgnoreCase(name)) {
                return atom;
            }
        }
        return null;
    }
}
