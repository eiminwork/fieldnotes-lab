package com.eotw.weave.item;

import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.ArmorMaterial;
import net.minecraft.world.item.crafting.Ingredient;

import java.util.EnumMap;
import java.util.Map;
import java.util.function.Supplier;

public class ArmorMaterials {
    private static final Map<ArmorItem.Type, Integer> HEALTH_FACTORS = Map.of(
        ArmorItem.Type.HELMET, 11,
        ArmorItem.Type.CHESTPLATE, 16,
        ArmorItem.Type.LEGGINGS, 15,
        ArmorItem.Type.BOOTS, 13
    );

    public static final ArmorMaterial FIRE = new ModArmorMaterial(
        "weave:fire", 20, Map.of(
            ArmorItem.Type.HELMET, 3,
            ArmorItem.Type.CHESTPLATE, 6,
            ArmorItem.Type.LEGGINGS, 5,
            ArmorItem.Type.BOOTS, 2
        ), 15, SoundEvents.ARMOR_EQUIP_CHAIN, 1.0f, 0.0f, () -> Ingredient.EMPTY
    );

    public static final ArmorMaterial ICE = new ModArmorMaterial(
        "weave:ice", 18, Map.of(
            ArmorItem.Type.HELMET, 2,
            ArmorItem.Type.CHESTPLATE, 5,
            ArmorItem.Type.LEGGINGS, 4,
            ArmorItem.Type.BOOTS, 2
        ), 12, SoundEvents.ARMOR_EQUIP_IRON, 0.5f, 0.0f, () -> Ingredient.EMPTY
    );

    public static final ArmorMaterial DEATH = new ModArmorMaterial(
        "weave:death", 22, Map.of(
            ArmorItem.Type.HELMET, 3,
            ArmorItem.Type.CHESTPLATE, 7,
            ArmorItem.Type.LEGGINGS, 6,
            ArmorItem.Type.BOOTS, 3
        ), 18, SoundEvents.ARMOR_EQUIP_NETHERITE, 2.0f, 0.1f, () -> Ingredient.EMPTY
    );

    public static final ArmorMaterial LIFE = new ModArmorMaterial(
        "weave:life", 19, Map.of(
            ArmorItem.Type.HELMET, 2,
            ArmorItem.Type.CHESTPLATE, 5,
            ArmorItem.Type.LEGGINGS, 4,
            ArmorItem.Type.BOOTS, 2
        ), 14, SoundEvents.ARMOR_EQUIP_GOLD, 0.5f, 0.0f, () -> Ingredient.EMPTY
    );

    public static final ArmorMaterial KNOWLEDGE = new ModArmorMaterial(
        "weave:knowledge", 16, Map.of(
            ArmorItem.Type.HELMET, 2,
            ArmorItem.Type.CHESTPLATE, 5,
            ArmorItem.Type.LEGGINGS, 4,
            ArmorItem.Type.BOOTS, 1
        ), 20, SoundEvents.ARMOR_EQUIP_DIAMOND, 1.5f, 0.05f, () -> Ingredient.EMPTY
    );

    public static final ArmorMaterial LIGHT = new ModArmorMaterial(
        "weave:light", 14, Map.of(
            ArmorItem.Type.HELMET, 2,
            ArmorItem.Type.CHESTPLATE, 4,
            ArmorItem.Type.LEGGINGS, 3,
            ArmorItem.Type.BOOTS, 1
        ), 25, SoundEvents.ARMOR_EQUIP_DIAMOND, 1.0f, 0.0f, () -> Ingredient.EMPTY
    );

    private record ModArmorMaterial(String name, int durabilityMultiplier,
                                     Map<ArmorItem.Type, Integer> protection,
                                     int enchantability, SoundEvent sound,
                                     float toughness, float knockbackResistance,
                                     Supplier<Ingredient> repairIngredient) implements ArmorMaterial {
        @Override
        public int getDurabilityForType(ArmorItem.Type type) {
            return HEALTH_FACTORS.get(type) * durabilityMultiplier;
        }

        @Override
        public int getDefenseForType(ArmorItem.Type type) {
            return protection.get(type);
        }

        @Override
        public int getEnchantmentValue() {
            return enchantability;
        }

        @Override
        public SoundEvent getEquipSound() {
            return sound;
        }

        @Override
        public Ingredient getRepairIngredient() {
            return repairIngredient.get();
        }

        @Override
        public String getName() {
            return name;
        }

        @Override
        public float getToughness() {
            return toughness;
        }

        @Override
        public float getKnockbackResistance() {
            return knockbackResistance;
        }
    }
}
