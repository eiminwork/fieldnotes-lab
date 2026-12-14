package com.eotw.weave.item;

import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.MediumType;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.core.Atom;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;

import javax.annotation.Nullable;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class GrimoireItem extends MediumItem {
    public GrimoireItem(Properties properties) {
        super(properties.stacksTo(1), MediumType.GRIMOIRE, Map.of());
    }

    @Override
    public void onCraftedBy(ItemStack stack, Level level, Player player) {
        super.onCraftedBy(stack, level, player);
        CompoundTag tag = stack.getOrCreateTag();
        if (!tag.contains("Spells")) {
            tag.put("Spells", new ListTag());
        }
    }

    public List<SpellDNA> getStoredSpells(ItemStack stack) {
        List<SpellDNA> list = new ArrayList<>();
        CompoundTag tag = stack.getTag();
        if (tag == null || !tag.contains("Spells")) return list;
        ListTag spells = tag.getList("Spells", Tag.TAG_COMPOUND);
        for (int i = 0; i < spells.size(); i++) {
            CompoundTag s = spells.getCompound(i);
            if (s.contains("Data")) {
                try {
                    SpellDNA dna = SpellDNA.fromJson(s.getString("Data"));
                    if (dna != null) list.add(dna);
                } catch (Exception e) {
                    // skip malformed entry
                }
            }
        }
        return list;
    }

    public void addSpell(ItemStack stack, SpellDNA dna) {
        CompoundTag tag = stack.getOrCreateTag();
        ListTag spells = tag.contains("Spells") ? tag.getList("Spells", Tag.TAG_COMPOUND) : new ListTag();
        CompoundTag entry = new CompoundTag();
        entry.putString("Data", dna.toJson());
        spells.add(entry);
        tag.put("Spells", spells);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, java.util.List<net.minecraft.network.chat.Component> tooltip, TooltipFlag flag) {
        super.appendHoverText(stack, level, tooltip, flag);
        int spells = getStoredSpells(stack).size();
        tooltip.add(net.minecraft.network.chat.Component.literal("Spells stored: " + spells));
    }
}