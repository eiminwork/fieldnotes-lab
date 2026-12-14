package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.core.Rarity;
import com.eotw.weave.core.RarityScoreEngine;
import com.eotw.weave.item.ItemGenerator;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.SignBlockEntity;
import net.minecraftforge.event.entity.living.LivingDeathEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.Random;

/**
 * Phase 4: Rarity death effects — scars, tombstones, and rifts.
 * When a Mythic+ mob dies, the chunk is permanently altered.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class RarityDeathHandler {

    private static final Random RANDOM = new Random();

    @SubscribeEvent
    public static void onLivingDeath(LivingDeathEvent event) {
        LivingEntity entity = event.getEntity();
        if (entity.level().isClientSide) return;
        if (!(entity.level() instanceof ServerLevel level)) return;

        // Calculate rarity of this kill
        int score = RarityScoreEngine.computeNaturalScore(level,
                entity.getBlockX(), entity.getBlockY(), entity.getBlockZ());

        // Bonus if killed by a player
        if (event.getSource().getEntity() instanceof ServerPlayer) {
            score += 2;
        }

        Rarity rarity = Rarity.fromScore(score);
        BlockPos pos = entity.blockPosition();

        switch (rarity) {
            case EPIC -> spawnColoredGround(level, pos, 0xAA00AA); // Purple spot, fades 1 day
            case MYTHIC -> {
                spawnPermanentScar(level, pos, 0xFFAA00); // Gold scar, attracts same-atom spawns
                if (event.getSource().getEntity() instanceof ServerPlayer player) {
                    player.sendSystemMessage(Component.literal("§6✦ Mythic death — the land remembers..."));
                }
            }
            case LEGENDARY -> {
                spawnTombstone(level, pos, entity);
                if (event.getSource().getEntity() instanceof ServerPlayer player) {
                    level.getServer().getPlayerList().broadcastSystemMessage(
                            Component.literal("§4§l✦ " + entity.getName().getString() + " fell! A Legendary tombstone marks their grave."), false);
                }
            }
            case COSMIC -> {
                spawnRift(level, pos);
                if (event.getSource().getEntity() instanceof ServerPlayer player) {
                    level.getServer().getPlayerList().broadcastSystemMessage(
                            Component.literal("§d§l✦ A COSMIC RIFT tears through reality at " + pos.toShortString() + "!"), false);
                }
            }
        }
    }

    private static void spawnColoredGround(ServerLevel level, BlockPos pos, int color) {
        // Place a colored stained glass to mark the spot
        for (int x = -1; x <= 1; x++) {
            for (int z = -1; z <= 1; z++) {
                BlockPos groundPos = pos.offset(x, 0, z);
                if (level.getBlockState(groundPos.below()).isSolid()) {
                    level.setBlock(groundPos, Blocks.MAGENTA_STAINED_GLASS.defaultBlockState(), 3);
                }
            }
        }
    }

    private static void spawnPermanentScar(ServerLevel level, BlockPos pos, int color) {
        // Create a permanent atom scar — replaces ground with crying obsidian pattern
        for (int x = -2; x <= 2; x++) {
            for (int z = -2; z <= 2; z++) {
                if (Math.abs(x) + Math.abs(z) <= 2) {
                    BlockPos scarPos = pos.offset(x, 0, z);
                    if (level.getBlockState(scarPos.below()).isSolid()) {
                        level.setBlock(scarPos, Blocks.CRYING_OBSIDIAN.defaultBlockState(), 3);
                    }
                }
            }
        }
        // Light source in center
        level.setBlock(pos, Blocks.SOUL_FIRE.defaultBlockState(), 3);
    }

    private static void spawnTombstone(ServerLevel level, BlockPos pos, LivingEntity entity) {
        // Place a golden block as tombstone marker
        level.setBlock(pos, Blocks.GOLD_BLOCK.defaultBlockState(), 3);
        level.setBlock(pos.above(), Blocks.TORCH.defaultBlockState(), 3);
        // Surround with torches at ground level
        level.setBlock(pos.north(), Blocks.TORCH.defaultBlockState(), 3);
        level.setBlock(pos.south(), Blocks.TORCH.defaultBlockState(), 3);
        level.setBlock(pos.east(), Blocks.TORCH.defaultBlockState(), 3);
        level.setBlock(pos.west(), Blocks.TORCH.defaultBlockState(), 3);
    }

    private static void spawnRift(ServerLevel level, BlockPos pos) {
        // Cosmic rift — creates a 5-block diameter area of end gateway + crying obsidian
        for (int x = -3; x <= 3; x++) {
            for (int z = -3; z <= 3; z++) {
                if (x*x + z*z <= 9) {
                    BlockPos riftPos = pos.offset(x, 0, z);
                    level.setBlock(riftPos, Blocks.END_GATEWAY.defaultBlockState(), 3);
                }
            }
        }
        // Center beacon beam
        level.setBlock(pos.above(), Blocks.BEACON.defaultBlockState(), 3);
    }
}