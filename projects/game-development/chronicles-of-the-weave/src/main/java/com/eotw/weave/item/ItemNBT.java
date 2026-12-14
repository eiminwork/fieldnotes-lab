package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.Rarity;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.world.item.ItemStack;

import java.util.ArrayList;
import java.util.List;

/**
 * Reads/writes proc-generated item data to/from NBT.
 */
public class ItemNBT {
    private static final String KEY_RARITY = "Rarity";
    private static final String KEY_ATTRS = "Attributes";

    public static void write(ItemStack stack, Rarity rarity, List<ItemAttribute> attrs) {
        CompoundTag tag = stack.getOrCreateTag();
        tag.putInt(KEY_RARITY, rarity.ordinal());

        ListTag list = new ListTag();
        for (ItemAttribute attr : attrs) {
            CompoundTag a = new CompoundTag();
            a.putString("Type", attr.type().name());
            a.putFloat("Value", attr.value());
            if (attr.atom() != null) {
                a.putString("Atom", attr.atom().name());
            }
            list.add(a);
        }
        tag.put(KEY_ATTRS, list);
    }

    public static Rarity readRarity(ItemStack stack) {
        if (!stack.hasTag()) return Rarity.COMMON;
        CompoundTag tag = stack.getTag();
        if (!tag.contains(KEY_RARITY)) return Rarity.COMMON;
        int id = tag.getInt(KEY_RARITY);
        return Rarity.fromId(id);
    }

    public static List<ItemAttribute> readAttributes(ItemStack stack) {
        List<ItemAttribute> list = new ArrayList<>();
        if (!stack.hasTag()) return list;
        CompoundTag tag = stack.getTag();
        if (!tag.contains(KEY_ATTRS)) return list;

        ListTag attrs = tag.getList(KEY_ATTRS, Tag.TAG_COMPOUND);
        for (int i = 0; i < attrs.size(); i++) {
            CompoundTag a = attrs.getCompound(i);
            ItemAttribute.AttributeType type = ItemAttribute.AttributeType.valueOf(a.getString("Type"));
            float value = a.getFloat("Value");
            Atom atom = a.contains("Atom") ? Atom.valueOf(a.getString("Atom")) : null;
            list.add(new ItemAttribute(type, value, atom));
        }
        return list;
    }
}