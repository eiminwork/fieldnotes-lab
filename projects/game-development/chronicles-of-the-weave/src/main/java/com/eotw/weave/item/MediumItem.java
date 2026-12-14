package com.eotw.weave.item;

import com.eotw.weave.core.Atom;
import com.eotw.weave.core.MediumType;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;

import javax.annotation.Nullable;
import java.util.List;
import java.util.Map;

public class MediumItem extends Item {
    private final MediumType mediumType;
    private final Map<Atom, Float> baseAtoms;

    public MediumItem(Properties properties, MediumType mediumType, Map<Atom, Float> baseAtoms) {
        super(properties);
        this.mediumType = mediumType;
        this.baseAtoms = baseAtoms;
    }

    public MediumItem(Properties properties, MediumType mediumType) {
        this(properties, mediumType, Map.of());
    }

    public MediumType getMediumType() {
        return mediumType;
    }

    public Map<Atom, Float> getBaseAtoms() {
        return baseAtoms;
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> tooltip, TooltipFlag flag) {
        super.appendHoverText(stack, level, tooltip, flag);
        tooltip.add(Component.literal("Medium: " + mediumType.name()));
        for (Map.Entry<Atom, Float> entry : baseAtoms.entrySet()) {
            tooltip.add(Component.literal("  " + entry.getKey().getDisplayName() + ": " + String.format("%.0f%%", entry.getValue() * 100)));
        }
    }

    // Remove invalid @Override
}