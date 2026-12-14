package com.eotw.weave.core;

public enum AuraMode {
    NONE,
    OFFENSE,
    DEFENSE;

    public String getDisplayName() {
        return switch (this) {
            case OFFENSE -> "⚔ Offense";
            case DEFENSE -> "🛡 Defense";
            case NONE -> "—";
        };
    }
}