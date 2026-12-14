package com.eotw.weave.client.gui;

import com.eotw.weave.capability.*;
import com.eotw.weave.core.Atom;
import com.eotw.weave.core.PlayerStats;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;

/**
 * Player Stats Overview Screen
 * Shows STR/DEX/INT/VIT/WIS/LUK + derived stats + atom fluencies + aura rank
 * Accessible via /weave stats command
 */
public class PlayerStatsScreen extends Screen {
    private static final int BG_COLOR = 0xCC111111;
    private static final int HEADER_COLOR = 0xFFFFAA00;
    private static final int STAT_COLOR = 0xFFFFFFFF;
    private static final int VALUE_COLOR = 0xFF55FF55;
    private static final int DERIVED_COLOR = 0xFFAAAAAA;

    private PlayerStats stats;

    public PlayerStatsScreen() {
        super(Component.literal("Weave Statistics"));
        // Default stats (will be recalculated from capabilities when server is available)
        stats = new PlayerStats();
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        super.render(gui, mouseX, mouseY, partialTick);

        int centerX = this.width / 2;
        int centerY = this.height / 2;
        int x = centerX - 130;
        int y = centerY - 110;

        // Background
        gui.fill(x - 5, y - 5, x + 270, y + 230, BG_COLOR);
        gui.fill(x - 5, y - 5, x + 270, y - 4, 0xFFFFAA00);
        gui.fill(x - 5, y + 224, x + 270, y + 225, 0xFFFFAA00);

        // Title
        gui.drawCenteredString(font, "§6=== WEAVE STATISTICS ===", centerX, y, HEADER_COLOR);

        // Primary Stats
        y += 16;
        gui.drawString(font, "§ePrimary Stats:", x + 5, y, HEADER_COLOR);
        y += 12;
        gui.drawString(font, String.format("§7STR: §a%d   §7DEX: §a%d   §7INT: §a%d", stats.getStrength(), stats.getDexterity(), stats.getIntelligence()), x + 10, y, STAT_COLOR);
        y += 10;
        gui.drawString(font, String.format("§7VIT: §a%d   §7WIS: §a%d   §7LUK: §a%d", stats.getVitality(), stats.getWisdom(), stats.getLuck()), x + 10, y, STAT_COLOR);

        // Derived Stats
        y += 16;
        gui.drawString(font, "§eDerived Stats:", x + 5, y, HEADER_COLOR);
        y += 12;
        gui.drawString(font, String.format("§7HP: §a%.0f   §7Mana: §a%.0f   §7Regen: §a%.1f/s", stats.getMaxHP(), stats.getManaPool(), stats.getManaRegenPerSecond()), x + 10, y, DERIVED_COLOR);
        y += 10;
        gui.drawString(font, String.format("§7Melee: §a+%.0f%%   §7Spell: §a+%.0f%%   §7Speed: §a+%.0f%%", (stats.getMeleeDamageMultiplier() - 1) * 100, (stats.getSpellDamageMultiplier() - 1) * 100, (stats.getAttackSpeedMultiplier() - 1) * 100), x + 10, y, DERIVED_COLOR);
        y += 10;
        gui.drawString(font, String.format("§7Crit: §a%.1f%%   §7Dodge: §a%.1f%%   §7XP: §a+%.0f%%", stats.getCritChance(), stats.getDodgeChance(), (stats.getXpGainMultiplier() - 1) * 100), x + 10, y, DERIVED_COLOR);
        y += 10;
        gui.drawString(font, String.format("§7Carry: §a%.0fkg   §7Mining: §a+%.0f%%   §7Rarity: §a+%.0f%%", stats.getCarryWeight(), (stats.getMiningSpeedMultiplier() - 1) * 100, stats.getRarityBonus()), x + 10, y, DERIVED_COLOR);

        // Atom Fluencies (from player capabilities)
        y += 16;
        gui.drawString(font, "§eAtom Fluencies (top 8):", x + 5, y, HEADER_COLOR);
        final int atomStartY = y + 12;
        Player player = Minecraft.getInstance().player;
        if (player != null) {
            player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                int lineY = atomStartY;
                int count = 0;
                for (Atom atom : Atom.values()) {
                    float fluency = data.getFluency(atom);
                    if (fluency > 0.01f && count < 8) {
                        int col = atom.getColorHex() | 0xFF000000;
                        gui.drawString(font, String.format("  %s: §a%.1f%%", atom.getDisplayName(), fluency * 100), x + 10, lineY, col);
                        lineY += 10;
                        count++;
                    }
                }
                if (count == 0) {
                    gui.drawString(font, "  §7No atoms awakened yet", x + 10, lineY, DERIVED_COLOR);
                }
            });
        }

        // Controls hint
        gui.drawCenteredString(font, "§7Press ESC to close", centerX, centerY + 120, DERIVED_COLOR);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }
}