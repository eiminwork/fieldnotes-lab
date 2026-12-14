package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Rarity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;

import java.util.*;

/**
 * Proc-generation system for magic items.
 * Creates items with random attributes scaled by rarity.
 * Boss drops get bonus attributes and higher rarity floor.
 */
public class ItemGenerator {
    private static final Random RANDOM = new Random();

    // Attribute pools per item type
    private static final List<ItemAttribute.AttributeType> WEAPON_ATTRS = List.of(
            ItemAttribute.AttributeType.DAMAGE,
            ItemAttribute.AttributeType.ATTACK_SPEED,
            ItemAttribute.AttributeType.CRIT_CHANCE,
            ItemAttribute.AttributeType.LIFESTEAL,
            ItemAttribute.AttributeType.THORNS,
            ItemAttribute.AttributeType.ATOM_BOOST,
            ItemAttribute.AttributeType.STRAIN_REDUCTION
    );

    private static final List<ItemAttribute.AttributeType> ARMOR_ATTRS = List.of(
            ItemAttribute.AttributeType.ARMOR,
            ItemAttribute.AttributeType.ARMOR_TOUGHNESS,
            ItemAttribute.AttributeType.DODGE_CHANCE,
            ItemAttribute.AttributeType.THORNS,
            ItemAttribute.AttributeType.ATOM_BOOST,
            ItemAttribute.AttributeType.MANA_BONUS
    );

    private static final List<ItemAttribute.AttributeType> TOOL_ATTRS = List.of(
            ItemAttribute.AttributeType.MINING_SPEED,
            ItemAttribute.AttributeType.DAMAGE,
            ItemAttribute.AttributeType.MANA_REGEN,
            ItemAttribute.AttributeType.ATOM_BOOST
    );

    private static final List<ItemAttribute.AttributeType> CONSUMABLE_ATTRS = List.of(
            ItemAttribute.AttributeType.MANA_BONUS,
            ItemAttribute.AttributeType.MANA_REGEN,
            ItemAttribute.AttributeType.ATOM_BOOST
    );

    /**
     * Generate a random weapon.
     */
    public static ItemStack generateWeapon(Rarity rarity) {
        ItemStack stack = new ItemStack(Items.IRON_SWORD); // Base item
        List<ItemAttribute> attrs = generateAttributes(WEAPON_ATTRS, rarity, 2 + rarity.getBonusAbilities());
        ItemNBT.write(stack, rarity, attrs);
        setDisplayName(stack, rarity, "Sword");
        return stack;
    }

    /**
     * Generate a random armor piece.
     */
    public static ItemStack generateArmor(Rarity rarity, ArmorItem.Type type) {
        ItemStack stack = new ItemStack(Items.IRON_CHESTPLATE); // Base — would be type-specific
        List<ItemAttribute> attrs = generateAttributes(ARMOR_ATTRS, rarity, 2 + rarity.getBonusAbilities());
        ItemNBT.write(stack, rarity, attrs);
        setDisplayName(stack, rarity, type.name().toLowerCase());
        return stack;
    }

    /**
     * Generate a random tool.
     */
    public static ItemStack generateTool(Rarity rarity) {
        ItemStack stack = new ItemStack(Items.IRON_PICKAXE);
        List<ItemAttribute> attrs = generateAttributes(TOOL_ATTRS, rarity, 2 + rarity.getBonusAbilities());
        ItemNBT.write(stack, rarity, attrs);
        setDisplayName(stack, rarity, "Pickaxe");
        return stack;
    }

    /**
     * Generate a random consumable.
     */
    public static ItemStack generateConsumable(Rarity rarity) {
        ItemStack stack = new ItemStack(Items.POTION);
        List<ItemAttribute> attrs = generateAttributes(CONSUMABLE_ATTRS, rarity, 1 + rarity.getBonusAbilities());
        ItemNBT.write(stack, rarity, attrs);
        setDisplayName(stack, rarity, "Elixir");
        return stack;
    }

    /**
     * Core attribute generation — picks random attributes and scales values by rarity.
     */
    private static List<ItemAttribute> generateAttributes(
            List<ItemAttribute.AttributeType> pool, Rarity rarity, int count) {
        List<ItemAttribute> attrs = new ArrayList<>();
        Set<ItemAttribute.AttributeType> used = new HashSet<>();

        float multiplier = rarity.getStatMultiplier();

        for (int i = 0; i < Math.min(count, pool.size()); i++) {
            ItemAttribute.AttributeType type;
            // Pick a random unused attribute
            List<ItemAttribute.AttributeType> available = new ArrayList<>(pool);
            available.removeAll(used);
            if (available.isEmpty()) break;

            type = available.get(RANDOM.nextInt(available.size()));
            used.add(type);

            // Generate value scaled by rarity
            float value = generateValue(type, multiplier);
            Atom atom = (type == ItemAttribute.AttributeType.ATOM_BOOST)
                    ? Atom.values()[RANDOM.nextInt(Atom.values().length)]
                    : null;

            attrs.add(new ItemAttribute(type, value, atom));
        }

        return attrs;
    }

    private static float generateValue(ItemAttribute.AttributeType type, float multiplier) {
        return switch (type) {
            case DAMAGE -> (3 + RANDOM.nextInt(8)) * multiplier;
            case ATTACK_SPEED -> (0.5f + RANDOM.nextFloat() * 1.5f) * multiplier;
            case ARMOR -> (2 + RANDOM.nextInt(6)) * multiplier;
            case ARMOR_TOUGHNESS -> (1 + RANDOM.nextFloat() * 3) * multiplier;
            case MINING_SPEED -> (1 + RANDOM.nextFloat() * 2) * multiplier;
            case MANA_BONUS -> (20 + RANDOM.nextInt(80)) * multiplier;
            case MANA_REGEN -> (0.5f + RANDOM.nextFloat() * 2) * multiplier;
            case CRIT_CHANCE -> (2 + RANDOM.nextFloat() * 8) * multiplier;
            case DODGE_CHANCE -> (1 + RANDOM.nextFloat() * 4) * multiplier;
            case ATOM_BOOST -> (0.05f + RANDOM.nextFloat() * 0.15f) * multiplier;
            case STRAIN_REDUCTION -> (0.05f + RANDOM.nextFloat() * 0.1f) * multiplier;
            case LIFESTEAL -> (0.03f + RANDOM.nextFloat() * 0.07f) * multiplier;
            case THORNS -> (1 + RANDOM.nextInt(5)) * multiplier;
        };
    }

    private static void setDisplayName(ItemStack stack, Rarity rarity, String baseName) {
        String prefix = switch (rarity) {
            case COMMON -> "§f";
            case UNCOMMON -> "§a";
            case RARE -> "§9";
            case EPIC -> "§d";
            case MYTHIC -> "§6";
            case LEGENDARY -> "§c";
            case COSMIC -> "§5";
        };
        stack.setHoverName(net.minecraft.network.chat.Component.literal(prefix + rarity.getDisplayName() + " " + baseName));
    }

    /**
     * Boss drop — guarantees higher rarity and bonus attributes.
     */
    public static ItemStack generateBossDrop(Rarity minRarity) {
        // Boss drops are at least the given rarity, up to MYTHIC
        Rarity[] bossRarities = {Rarity.RARE, Rarity.EPIC, Rarity.MYTHIC, Rarity.LEGENDARY};
        Rarity chosen = Arrays.stream(bossRarities)
                .filter(r -> r.ordinal() >= minRarity.ordinal())
                .toList().get(RANDOM.nextInt(Math.min(3, bossRarities.length - minRarity.ordinal() + 1)));

        ItemStack stack = generateWeapon(chosen);
        // Add one extra attribute for boss drop
        List<ItemAttribute> attrs = ItemNBT.readAttributes(stack);
        attrs.add(new ItemAttribute(
                ItemAttribute.AttributeType.DAMAGE,
                5 + chosen.getBonusAbilities() * 3,
                null
        ));
        ItemNBT.write(stack, chosen, attrs);
        return stack;
    }
}