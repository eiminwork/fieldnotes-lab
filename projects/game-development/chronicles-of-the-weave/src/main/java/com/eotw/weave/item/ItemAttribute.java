package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import net.minecraft.network.chat.Component;

import java.util.List;

/**
 * Defines a single attribute on a proc-generated item.
 */
public record ItemAttribute(
        AttributeType type,
        float value,
        Atom atom
) {
    public Component getTooltip() {
        return Component.literal(type.getDisplay() + " " + formatValue());
    }

    private String formatValue() {
        return switch (type) {
            case DAMAGE -> "+" + (int)value + " damage";
            case ATTACK_SPEED -> "+" + String.format("%.1f", value) + " speed";
            case ARMOR -> "+" + (int)value + " armor";
            case ARMOR_TOUGHNESS -> "+" + value + " toughness";
            case MINING_SPEED -> "+" + String.format("%.1f", value) + " mining";
            case MANA_BONUS -> "+" + (int)value + " mana";
            case MANA_REGEN -> "+" + String.format("%.1f", value) + " regen";
            case CRIT_CHANCE -> "+" + String.format("%.1f", value) + "% crit";
            case DODGE_CHANCE -> "+" + String.format("%.1f", value) + "% dodge";
            case ATOM_BOOST -> "+" + (int)(value * 100) + "% " + atom.getDisplayName();
            case STRAIN_REDUCTION -> "-" + (int)(value * 100) + "% strain";
            case LIFESTEAL -> "+" + (int)(value * 100) + "% lifesteal";
            case THORNS -> (int)value + "% thorns";
        };
    }

    public enum AttributeType {
        DAMAGE("Damage"),
        ATTACK_SPEED("Attack Speed"),
        ARMOR("Armor"),
        ARMOR_TOUGHNESS("Toughness"),
        MINING_SPEED("Mining Speed"),
        MANA_BONUS("Mana"),
        MANA_REGEN("Mana Regen"),
        CRIT_CHANCE("Crit Chance"),
        DODGE_CHANCE("Dodge Chance"),
        ATOM_BOOST("Atom Boost"),
        STRAIN_REDUCTION("Strain Reduction"),
        LIFESTEAL("Lifesteal"),
        THORNS("Thorns");

        private final String display;
        AttributeType(String display) { this.display = display; }
        public String getDisplay() { return display; }
    }
}