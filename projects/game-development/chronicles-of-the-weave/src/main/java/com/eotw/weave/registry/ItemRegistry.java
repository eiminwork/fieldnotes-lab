package com.eotw.weave.registry;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;
import com.eotw.weave.item.*;
import net.minecraft.world.food.FoodProperties;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.AxeItem;
import net.minecraft.world.item.BowItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.PickaxeItem;
import net.minecraft.world.item.ShovelItem;
import net.minecraft.world.item.SwordItem;
import net.minecraft.world.item.Tiers;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

import java.util.Map;

public class ItemRegistry {
    public static final DeferredRegister<Item> ITEMS =
        DeferredRegister.create(ForgeRegistries.ITEMS, WeaveMod.MOD_ID);

    // ========== Materials ==========
    public static final RegistryObject<Item> FIRE_ESSENCE = ITEMS.register("fire_essence",
        () -> new MaterialItem(new Item.Properties()));
    public static final RegistryObject<Item> ICE_SHARD = ITEMS.register("ice_shard",
        () -> new MaterialItem(new Item.Properties()));
    public static final RegistryObject<Item> DEATH_ASH = ITEMS.register("death_ash",
        () -> new MaterialItem(new Item.Properties()));
    public static final RegistryObject<Item> LIFE_BLOOM = ITEMS.register("life_bloom",
        () -> new MaterialItem(new Item.Properties()));
    public static final RegistryObject<Item> KNOWLEDGE_FRAGMENT = ITEMS.register("knowledge_fragment",
        () -> new MaterialItem(new Item.Properties()));
    public static final RegistryObject<Item> LIGHT_CRYSTAL = ITEMS.register("light_crystal",
        () -> new MaterialItem(new Item.Properties()));

    // ========== Consumables (food/plants for atom gain) ==========
    public static final RegistryObject<Item> EMBER_FRUIT = ITEMS.register("ember_fruit",
        () -> new ConsumableItem(new Item.Properties().stacksTo(16).food(new FoodProperties.Builder().alwaysEat().nutrition(2).saturationMod(0.1f).build()), 1, 0, Map.of(Atom.FIRE, 0.01f)));
    public static final RegistryObject<Item> FROST_BERRY = ITEMS.register("frost_berry",
        () -> new ConsumableItem(new Item.Properties().stacksTo(16).food(new FoodProperties.Builder().alwaysEat().nutrition(2).saturationMod(0.1f).build()), 1, 0, Map.of(Atom.ICE, 0.01f)));
    public static final RegistryObject<Item> SHADE_MUSHROOM = ITEMS.register("shade_mushroom",
        () -> new ConsumableItem(new Item.Properties().stacksTo(16).food(new FoodProperties.Builder().alwaysEat().nutrition(2).saturationMod(0.1f).build()), 0, 6, Map.of(Atom.SHADOW, 0.01f)));

    // ========== Tools ==========
    public static final RegistryObject<Item> FIRE_PICKAXE = ITEMS.register("fire_pickaxe",
        () -> new FirePickaxeItem(new Item.Properties().stacksTo(1).durability(800)));
    public static final RegistryObject<Item> ICE_SHOVEL = ITEMS.register("ice_shovel",
        () -> new IceShovelItem(new Item.Properties().stacksTo(1).durability(800)));

    // ========== Elemental Weapons ==========
    public static final RegistryObject<Item> FIRE_SWORD = ITEMS.register("fire_sword",
        () -> new FireSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ICE_SWORD = ITEMS.register("ice_sword",
        () -> new IceSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHTNING_AXE = ITEMS.register("lightning_axe",
        () -> new LightningAxeItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHTNING_SWORD = ITEMS.register("lightning_sword",
        () -> new LightningSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHTNING_HAMMER = ITEMS.register("lightning_hammer",
        () -> new LightningHammerItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> FIRE_BOW = ITEMS.register("fire_bow",
        () -> new FireBowItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ICE_STAFF = ITEMS.register("ice_staff",
        () -> new IceStaffItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DEATH_STAFF = ITEMS.register("death_staff",
        () -> new DeathStaffItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIFE_STAFF = ITEMS.register("life_staff",
        () -> new LifeStaffItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHT_STAFF = ITEMS.register("light_staff",
        () -> new LightStaffItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> KNOWLEDGE_SWORD = ITEMS.register("knowledge_sword",
        () -> new KnowledgeSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DEATH_SWORD = ITEMS.register("death_sword",
        () -> new DeathSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIFE_SWORD = ITEMS.register("life_sword",
        () -> new LifeSwordItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHT_SWORD = ITEMS.register("light_sword",
        () -> new LightSwordItem(new Item.Properties().stacksTo(1)));

    // ========== Elemental Armor (24 pieces) ==========
    public static final RegistryObject<Item> FIRE_HELMET = ITEMS.register("fire_helmet",
        () -> new FireHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> FIRE_CHESTPLATE = ITEMS.register("fire_chestplate",
        () -> new FireChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> FIRE_LEGGINGS = ITEMS.register("fire_leggings",
        () -> new FireLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> FIRE_BOOTS = ITEMS.register("fire_boots",
        () -> new FireBootsItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> ICE_HELMET = ITEMS.register("ice_helmet",
        () -> new IceHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ICE_CHESTPLATE = ITEMS.register("ice_chestplate",
        () -> new IceChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ICE_LEGGINGS = ITEMS.register("ice_leggings",
        () -> new IceLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ICE_BOOTS = ITEMS.register("ice_boots",
        () -> new IceBootsItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> DEATH_HELMET = ITEMS.register("death_helmet",
        () -> new DeathHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DEATH_CHESTPLATE = ITEMS.register("death_chestplate",
        () -> new DeathChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DEATH_LEGGINGS = ITEMS.register("death_leggings",
        () -> new DeathLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> DEATH_BOOTS = ITEMS.register("death_boots",
        () -> new DeathBootsItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> LIFE_HELMET = ITEMS.register("life_helmet",
        () -> new LifeHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIFE_CHESTPLATE = ITEMS.register("life_chestplate",
        () -> new LifeChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIFE_LEGGINGS = ITEMS.register("life_leggings",
        () -> new LifeLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIFE_BOOTS = ITEMS.register("life_boots",
        () -> new LifeBootsItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> KNOWLEDGE_HELMET = ITEMS.register("knowledge_helmet",
        () -> new KnowledgeHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> KNOWLEDGE_CHESTPLATE = ITEMS.register("knowledge_chestplate",
        () -> new KnowledgeChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> KNOWLEDGE_LEGGINGS = ITEMS.register("knowledge_leggings",
        () -> new KnowledgeLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> KNOWLEDGE_BOOTS = ITEMS.register("knowledge_boots",
        () -> new KnowledgeBootsItem(new Item.Properties().stacksTo(1)));

    public static final RegistryObject<Item> LIGHT_HELMET = ITEMS.register("light_helmet",
        () -> new LightHelmetItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHT_CHESTPLATE = ITEMS.register("light_chestplate",
        () -> new LightChestplateItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHT_LEGGINGS = ITEMS.register("light_leggings",
        () -> new LightLeggingsItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> LIGHT_BOOTS = ITEMS.register("light_boots",
        () -> new LightBootsItem(new Item.Properties().stacksTo(1)));

    // ========== Mediums ==========
    public static final RegistryObject<Item> WAND = ITEMS.register("wand",
        () -> new WandItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> ORB = ITEMS.register("orb",
        () -> new OrbItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> TOME = ITEMS.register("tome",
        () -> new TomeItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> GRIMOIRE = ITEMS.register("grimoire",
        () -> new GrimoireItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> SPELL_TOME = ITEMS.register("spell_tome",
        () -> new GrimoireItem(new Item.Properties().stacksTo(1)));
    public static final RegistryObject<Item> CRYSTAL = ITEMS.register("crystal",
        () -> new CrystalItem(new Item.Properties().stacksTo(16)));
    public static final RegistryObject<Item> BLOODSTONE = ITEMS.register("bloodstone",
        () -> new BloodstoneItem(new Item.Properties().stacksTo(16)));

    public static void register(net.minecraftforge.eventbus.api.IEventBus eventBus) {
        ITEMS.register(eventBus);
    }
}