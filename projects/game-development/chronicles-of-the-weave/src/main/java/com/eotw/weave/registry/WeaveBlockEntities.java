package com.eotw.weave.registry;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.world.block.AtomWellBlock;
import com.eotw.weave.world.block.AtomWellBlockEntity;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class WeaveBlockEntities {
    public static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
        DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, WeaveMod.MOD_ID);

    public static final RegistryObject<BlockEntityType<AtomWellBlockEntity>> ATOM_WELL =
        BLOCK_ENTITIES.register("atom_well", () ->
            BlockEntityType.Builder.of(AtomWellBlockEntity::new,
                // Register with the block directly
                WeaveBlocks.ATOM_WELL.get()
            ).build(null)
        );
}