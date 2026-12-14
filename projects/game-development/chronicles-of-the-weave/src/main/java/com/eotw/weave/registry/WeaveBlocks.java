package com.eotw.weave.registry;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.world.block.AtomWellBlock;
import net.minecraft.world.level.block.Block;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class WeaveBlocks {
    public static final DeferredRegister<Block> BLOCKS =
        DeferredRegister.create(ForgeRegistries.BLOCKS, WeaveMod.MOD_ID);

    public static final RegistryObject<Block> ATOM_WELL = BLOCKS.register("atom_well",
        AtomWellBlock::new);
}