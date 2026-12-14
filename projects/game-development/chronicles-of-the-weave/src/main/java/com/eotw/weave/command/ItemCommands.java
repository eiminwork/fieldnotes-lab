package com.eotw.weave.command;

import com.eotw.weave.core.Rarity;
import com.eotw.weave.item.ArmorItem;
import com.eotw.weave.item.ItemGenerator;
import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.IntegerArgumentType;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;

public class ItemCommands {
    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("weave")
                .then(Commands.literal("item")
                        .then(Commands.literal("weapon")
                                .then(Commands.argument("rarity", IntegerArgumentType.integer(0, 6))
                                        .executes(ctx -> giveWeapon(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "rarity")))))
                        .then(Commands.literal("armor")
                                .then(Commands.argument("rarity", IntegerArgumentType.integer(0, 6))
                                        .executes(ctx -> giveArmor(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "rarity")))))
                        .then(Commands.literal("tool")
                                .then(Commands.argument("rarity", IntegerArgumentType.integer(0, 6))
                                        .executes(ctx -> giveTool(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "rarity")))))
                        .then(Commands.literal("boss")
                                .then(Commands.argument("minRarity", IntegerArgumentType.integer(0, 6))
                                        .executes(ctx -> giveBossDrop(ctx.getSource(), IntegerArgumentType.getInteger(ctx, "minRarity")))))
                ));
    }

    private static int giveWeapon(CommandSourceStack source, int rarityId) throws CommandSyntaxException {
        Player player = source.getPlayerOrException();
        Rarity rarity = Rarity.fromId(rarityId);
        ItemStack stack = ItemGenerator.generateWeapon(rarity);
        player.getInventory().add(stack);
        source.sendSuccess(() -> net.minecraft.network.chat.Component.literal("Gave " + rarity.getDisplayName() + " weapon"), true);
        return 1;
    }

    private static int giveArmor(CommandSourceStack source, int rarityId) throws CommandSyntaxException {
        Player player = source.getPlayerOrException();
        Rarity rarity = Rarity.fromId(rarityId);
        ItemStack stack = ItemGenerator.generateArmor(rarity, ArmorItem.Type.CHESTPLATE);
        player.getInventory().add(stack);
        source.sendSuccess(() -> net.minecraft.network.chat.Component.literal("Gave " + rarity.getDisplayName() + " armor"), true);
        return 1;
    }

    private static int giveTool(CommandSourceStack source, int rarityId) throws CommandSyntaxException {
        Player player = source.getPlayerOrException();
        Rarity rarity = Rarity.fromId(rarityId);
        ItemStack stack = ItemGenerator.generateTool(rarity);
        player.getInventory().add(stack);
        source.sendSuccess(() -> net.minecraft.network.chat.Component.literal("Gave " + rarity.getDisplayName() + " tool"), true);
        return 1;
    }

    private static int giveBossDrop(CommandSourceStack source, int minRarityId) throws CommandSyntaxException {
        Player player = source.getPlayerOrException();
        Rarity minRarity = Rarity.fromId(minRarityId);
        ItemStack stack = ItemGenerator.generateBossDrop(minRarity);
        player.getInventory().add(stack);
        source.sendSuccess(() -> net.minecraft.network.chat.Component.literal("Gave boss drop (min " + minRarity.getDisplayName() + ")"), true);
        return 1;
    }
}