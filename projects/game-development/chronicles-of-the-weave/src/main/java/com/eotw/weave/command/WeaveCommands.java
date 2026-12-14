package com.eotw.weave.command;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.eotw.weave.capability.*;
import com.eotw.weave.core.Atom;
import com.eotw.weave.core.PlayerStats;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;

public class WeaveCommands {
    public static void register(CommandDispatcher<CommandSourceStack> dispatcher) {
        dispatcher.register(Commands.literal("weave")
            .requires(s -> s.hasPermission(2))
            // /weave debug — system overview
            .then(Commands.literal("debug")
                .executes(ctx -> {
                    ctx.getSource().sendSuccess(() -> Component.literal("§6=== WEAVE DEBUG ==="), false);
                    ctx.getSource().sendSuccess(() -> Component.literal("§aForms: 30 | Behaviors: 22 | Atoms: 24"), false);
                    ctx.getSource().sendSuccess(() -> Component.literal("§eAvailable: /weave test <system> | /weave stats"), false);
                    return 1;
                }))
            // /weave stats — shows stats in chat
            .then(Commands.literal("stats")
                .executes(ctx -> {
                    ServerPlayer player = ctx.getSource().getPlayerOrException();
                    PlayerStats stats = PlayerStats.calculate(player);
                    for (String line : stats.getFormattedStats().split("\n")) {
                        player.sendSystemMessage(Component.literal("§a" + line));
                    }
                    return 1;
                }))
            // /weave test <system> — run diagnostic tests
            .then(Commands.literal("test")
                .then(Commands.argument("system", StringArgumentType.word())
                    .executes(ctx -> {
                        String system = StringArgumentType.getString(ctx, "system");
                        ServerPlayer player = ctx.getSource().getPlayerOrException();
                        return runTest(player, system.toLowerCase());
                    })))
        );
    }

    private static int runTest(ServerPlayer player, String system) {
        switch (system) {
            case "atoms" -> {
                player.sendSystemMessage(Component.literal("§6=== ATOM SYSTEM TEST ==="));
                var cap = player.getCapability(PlayerAtomProvider.PLAYER_ATOM);
                if (cap.isPresent()) {
                    cap.ifPresent(data -> {
                        player.sendSystemMessage(Component.literal("§aChosen Race: " + (data.getChosenRace() != null ? data.getChosenRace().getDisplayName() : "§7None")));
                        int count = 0;
                        for (Atom atom : Atom.values()) {
                            float fluency = data.getFluency(atom);
                            if (fluency > 0.01f) {
                                player.sendSystemMessage(Component.literal(String.format("  %s: §a%.1f%%", atom.getDisplayName(), fluency * 100)));
                                count++;
                            }
                        }
                        player.sendSystemMessage(Component.literal("§eTotal: " + count + " atoms active"));
                        player.sendSystemMessage(Component.literal("§eSealed: " + data.getSealedAtoms().size() + " atoms"));
                    });
                } else {
                    player.sendSystemMessage(Component.literal("§cERROR: Atom capability not found"));
                }
                return 1;
            }
            case "mana" -> {
                player.sendSystemMessage(Component.literal("§6=== MANA SYSTEM TEST ==="));
                var cap = player.getCapability(ManaProvider.MANA);
                if (cap.isPresent()) {
                    cap.ifPresent(data -> {
                        player.sendSystemMessage(Component.literal(String.format("§aCurrent: §e%.0f / %.0f  (+%.1f/s)", data.getCurrentMana(), data.getMaxMana(), data.getRegenPerSecond())));
                        player.sendSystemMessage(Component.literal("§aCan cast 20 mana: " + (data.canCast(20) ? "§aYES" : "§cNO")));
                    });
                } else {
                    player.sendSystemMessage(Component.literal("§cERROR: Mana capability not found"));
                }
                return 1;
            }
            case "aura" -> {
                player.sendSystemMessage(Component.literal("§6=== AURA SYSTEM TEST ==="));
                var cap = player.getCapability(PlayerAuraProvider.PLAYER_AURA);
                if (cap.isPresent()) {
                    cap.ifPresent(data -> {
                        player.sendSystemMessage(Component.literal(String.format("§aRank: §e%s   §aStrain: §e%d   §aPool: §e%d",
                                data.getRank().name(), data.getStrain(), data.getCurrentPool())));
                        player.sendSystemMessage(Component.literal("§aAwakened: " + (data.isAwakened() ? "§aYES" : "§cNO")));
                        player.sendSystemMessage(Component.literal("§aMode: §e" + data.getMode().name()));
                    });
                } else {
                    player.sendSystemMessage(Component.literal("§cERROR: Aura capability not found"));
                }
                return 1;
            }
            case "stats" -> {
                player.sendSystemMessage(Component.literal("§6=== STATS SYSTEM TEST ==="));
                PlayerStats stats = PlayerStats.calculate(player);
                for (String line : stats.getFormattedStats().split("\n")) {
                    player.sendSystemMessage(Component.literal("§a" + line));
                }
                return 1;
            }
            case "grimoire" -> {
                player.sendSystemMessage(Component.literal("§6=== GRIMOIRE TEST ==="));
                var cap = player.getCapability(GrimoireProvider.GRIMOIRE);
                if (cap.isPresent()) {
                    cap.ifPresent(data -> {
                        player.sendSystemMessage(Component.literal("§aSpells known: §e" + data.getKnownSpells().size()));
                        player.sendSystemMessage(Component.literal("§aInsight: §e" + data.getInsight()));
                        player.sendSystemMessage(Component.literal("§aComposites discovered: §e" + data.getDiscoveredComposites().size()));
                        if (data.hasSelectedSpell()) {
                            player.sendSystemMessage(Component.literal("§aSelected spell atoms: §e" + data.getSelectedSpell().getAtoms().size()));
                        }
                    });
                } else {
                    player.sendSystemMessage(Component.literal("§cERROR: Grimoire capability not found"));
                }
                return 1;
            }
            case "faction" -> {
                player.sendSystemMessage(Component.literal("§6=== FACTION TEST ==="));
                var cap = player.getCapability(FactionProvider.FACTION);
                if (cap.isPresent()) {
                    cap.ifPresent(data -> {
                        data.getAllReputation().forEach((faction, rep) -> {
                            player.sendSystemMessage(Component.literal(String.format("  §e%s§r: §a%d §7(%s, %.0f%% off)", faction, rep, data.getReputationTier(faction), data.getDiscount(faction) * 100)));
                        });
                        player.sendSystemMessage(Component.literal("§aActive faction: §e" + (data.getActiveFaction().isEmpty() ? "§7None" : data.getActiveFaction())));
                    });
                } else {
                    player.sendSystemMessage(Component.literal("§cERROR: Faction capability not found"));
                }
                return 1;
            }
            default -> {
                player.sendSystemMessage(Component.literal("§6Usage: /weave test <system>"));
                player.sendSystemMessage(Component.literal("§eAvailable systems: atoms, mana, aura, stats, grimoire, faction"));
                return 0;
            }
        }
    }
}