package com.eotw.weave.item;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;

import java.util.Random;

/**
 * Ego Item System — 15% of Rare+ drops become Ego items with personalities.
 * Each has 4 levels (Dormant → Aware → Willful → Sovereign) and L3 quests.
 * 8 Personalities: BRAVE, CUNNING, VENGEFUL, MERCIFUL, ARCANE, ANCIENT, CURSED, CHAOTIC
 */
public class EgoItemHandler {
    private static final Random RANDOM = new Random();
    private static final String EGO_TAG = "weave:EgoData";

    public enum Personality {
        BRAVE("Brave", "§c"),
        CUNNING("Cunning", "§a"),
        VENGEFUL("Vengeful", "§4"),
        MERCIFUL("Merciful", "§d"),
        ARCANE("Arcane", "§b"),
        ANCIENT("Ancient", "§6"),
        CURSED("Cursed", "§5"),
        CHAOTIC("Chaotic", "§d");

        public final String name;
        public final String color;

        Personality(String name, String color) {
            this.name = name;
            this.color = color;
        }
    }

    public enum EgoLevel {
        DORMANT(0, 0, 1.0f),
        AWARE(50, 1, 1.1f),
        WILLFUL(200, 2, 1.2f),
        SOVEREIGN(1000, 3, 1.3f);

        public final int killsRequired;
        public final int memorySlots;
        public final float damageMultiplier;

        EgoLevel(int kills, int slots, float dmgMult) {
            this.killsRequired = kills;
            this.memorySlots = slots;
            this.damageMultiplier = dmgMult;
        }
    }

    public static boolean isEgoItem(ItemStack stack) {
        return stack.getTag() != null && stack.getTag().contains(EGO_TAG);
    }

    /**
     * Make an item ego (15% chance for Rare+ items).
     */
    public static ItemStack tryMakeEgo(ItemStack stack, int rarityOrdinal) {
        // Only Rare+ (ordinal >= 2) can be ego
        if (rarityOrdinal < 2) return stack;
        if (RANDOM.nextFloat() > 0.15f) return stack; // 15% chance

        CompoundTag tag = stack.getOrCreateTagElement(EGO_TAG);
        Personality[] personalities = Personality.values();
        Personality personality = personalities[RANDOM.nextInt(personalities.length)];

        tag.putString("Personality", personality.name());
        tag.putInt("Level", 0); // Dormant
        tag.putInt("Kills", 0);

        // Store a memory slot for Willful+
        tag.putString("Memory_0", "");

        stack.addTagElement(EGO_TAG, tag);

        // Update display name
        String egoName = personality.color + "Ego " + personality.name + " " + stack.getHoverName().getString();
        stack.setHoverName(net.minecraft.network.chat.Component.literal(egoName));

        return stack;
    }

    /**
     * Get the personality of an ego item.
     */
    public static Personality getPersonality(ItemStack stack) {
        CompoundTag tag = stack.getTagElement(EGO_TAG);
        if (tag == null) return null;
        try {
            return Personality.valueOf(tag.getString("Personality"));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /**
     * Get the ego level of an item.
     */
    public static EgoLevel getLevel(ItemStack stack) {
        CompoundTag tag = stack.getTagElement(EGO_TAG);
        if (tag == null) return EgoLevel.DORMANT;
        int kills = tag.getInt("Kills");

        if (kills >= EgoLevel.SOVEREIGN.killsRequired) return EgoLevel.SOVEREIGN;
        if (kills >= EgoLevel.WILLFUL.killsRequired) return EgoLevel.WILLFUL;
        if (kills >= EgoLevel.AWARE.killsRequired) return EgoLevel.AWARE;
        return EgoLevel.DORMANT;
    }

    /**
     * Register a kill with an ego item. Returns the new level if it changed.
     */
    public static EgoLevel registerKill(ItemStack stack, Player player) {
        CompoundTag tag = stack.getTagElement(EGO_TAG);
        if (tag == null) return EgoLevel.DORMANT;

        int kills = tag.getInt("Kills") + 1;
        tag.putInt("Kills", kills);

        EgoLevel oldLevel = getLevel(stack);
        EgoLevel newLevel = EgoLevel.DORMANT;
        if (kills >= EgoLevel.SOVEREIGN.killsRequired) newLevel = EgoLevel.SOVEREIGN;
        else if (kills >= EgoLevel.WILLFUL.killsRequired) newLevel = EgoLevel.WILLFUL;
        else if (kills >= EgoLevel.AWARE.killsRequired) newLevel = EgoLevel.AWARE;

        if (newLevel.ordinal() > oldLevel.ordinal()) {
            // Level up!
            tag.putInt("Level", newLevel.ordinal());
            player.displayClientMessage(
                    net.minecraft.network.chat.Component.literal(
                            "§d✦ Your " + getPersonality(stack).name + " ego item awakens! (" + newLevel.name() + ")"
                    ), false);

            // At Willful, assign L3 quest
            if (newLevel == EgoLevel.WILLFUL) {
                String quest = generateQuestForPersonality(getPersonality(stack));
                tag.putString("Quest", quest);
                player.displayClientMessage(
                        net.minecraft.network.chat.Component.literal(
                                "§6⚔ Ego Quest: " + quest
                        ), false);
            }
        }

        return newLevel;
    }

    /**
     * Get the L1 ability description for this ego personality.
     */
    public static String getL1Ability(Personality p) {
        return switch (p) {
            case BRAVE -> "Last Stand: +50% damage below 15% HP";
            case CUNNING -> "Ambush: +30% damage from behind";
            case VENGEFUL -> "Retribution: 20% of damage reflected";
            case MERCIFUL -> "Mercy: Heals for 10% of damage dealt";
            case ARCANE -> "Arcane Surge: +20% mana regen";
            case ANCIENT -> "Ancient Knowledge: +10% insight gain";
            case CURSED -> "Cursed Strikes: 10% chance to weaken enemy";
            case CHAOTIC -> "Wild Magic: 5% chance for double effect";
        };
    }

    /**
     * Generate a quest for an ego item when it reaches Willful.
     */
    private static String generateQuestForPersonality(Personality p) {
        return switch (p) {
            case BRAVE -> "Survive 5 near-death experiences (HP < 20%)";
            case CUNNING -> "Backstab 50 enemies from behind";
            case VENGEFUL -> "Die 10 times while equipped";
            case MERCIFUL -> "Heal 1000 HP total through effects";
            case ARCANE -> "Cast 500 spells while holding this item";
            case ANCIENT -> "Discover 5 composite effects";
            case CURSED -> "Curse 100 enemies with negative effects";
            case CHAOTIC -> "Trigger 20 wild magic procs";
        };
    }

    /**
     * Check if an ego item's L3 quest is complete.
     */
    public static boolean isQuestComplete(ItemStack stack, Player player) {
        Personality p = getPersonality(stack);
        if (p == null) return false;

        // Simplified tracking — in full implementation this would use capability counters
        CompoundTag tag = stack.getTagElement(EGO_TAG);
        if (tag == null) return false;
        return tag.getBoolean("QuestComplete");
    }

    /**
     * Mark L3 quest as complete.
     */
    public static void completeQuest(ItemStack stack) {
        CompoundTag tag = stack.getTagElement(EGO_TAG);
        if (tag != null) {
            tag.putBoolean("QuestComplete", true);
        }
    }

    /**
     * Apply L1 passive ability effects. Called from combat handlers.
     */
    public static float modifyDamage(Personality p, float incomingDamage, float currentHealth, float maxHealth) {
        return switch (p) {
            case BRAVE -> (currentHealth / maxHealth < 0.15f) ? incomingDamage * 0.5f : incomingDamage;
            default -> incomingDamage;
        };
    }

    /**
     * Apply outgoing damage modification based on personality.
     */
    public static float modifyOutgoingDamage(Personality p, float damage, boolean fromBehind) {
        return switch (p) {
            case CUNNING -> fromBehind ? damage * 1.3f : damage;
            case MERCIFUL -> damage; // Healing is handled separately
            default -> damage;
        };
    }
}