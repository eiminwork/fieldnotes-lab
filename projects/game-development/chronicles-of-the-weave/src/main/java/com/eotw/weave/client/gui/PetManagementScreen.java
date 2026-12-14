package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Pet Management Screen — View, summon, dismiss, and evolve pets.
 * Shows bond level, evolution progress, atom affinities, and status.
 */
public class PetManagementScreen extends Screen {
    private static final int LEFT_PANEL_X = 10;
    private static final int LEFT_PANEL_Y = 30;
    private static final int LEFT_PANEL_W = 130;
    private static final int LEFT_PANEL_H = 200;
    private static final int RIGHT_X = 150;
    private static final int RIGHT_Y = 30;
    private static final int RIGHT_W = 290;
    private static final int RIGHT_H = 200;

    public PetManagementScreen() {
        super(Component.literal("Pet Management"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int centerX = width / 2;

        gui.drawCenteredString(font, "§l§6✦ PET COMPANIONS ✦", centerX, 12, 0xFFAA44);

        // Left panel — pet list
        gui.fill(LEFT_PANEL_X, LEFT_PANEL_Y, LEFT_PANEL_X + LEFT_PANEL_W, LEFT_PANEL_Y + LEFT_PANEL_H, 0x88332222);
        gui.drawCenteredString(font, "§lYOUR PETS", LEFT_PANEL_X + LEFT_PANEL_W/2, LEFT_PANEL_Y + 8, 0xFFAA66);

        // Sample pet entry (placeholder)
        gui.drawCenteredString(font, "§7(no pets yet)", LEFT_PANEL_X + LEFT_PANEL_W/2, LEFT_PANEL_Y + 40, 0x666666);
        gui.drawCenteredString(font, "§7Tame wild creatures", LEFT_PANEL_X + LEFT_PANEL_W/2, LEFT_PANEL_Y + 55, 0x555555);
        gui.drawCenteredString(font, "§7to build your stable", LEFT_PANEL_X + LEFT_PANEL_W/2, LEFT_PANEL_Y + 68, 0x555555);

        // Right panel — pet details
        gui.fill(RIGHT_X, RIGHT_Y, RIGHT_X + RIGHT_W, RIGHT_Y + RIGHT_H, 0x88333344);

        // Pet info placeholder
        int infoX = RIGHT_X + 15;
        int infoY = RIGHT_Y + 15;

        gui.drawString(font, "§l§ePet Details", infoX, infoY, 0xFFCC88);
        gui.drawString(font, "§7Select a pet from the left panel", infoX, infoY + 20, 0x666666);
        gui.drawString(font, "", infoX, infoY + 40, 0);
        gui.drawString(font, "§8Species: ---", infoX, infoY + 52, 0x666666);
        gui.drawString(font, "§8Bond: ---/1000", infoX, infoY + 64, 0x666666);
        gui.drawString(font, "§8Evo Points: ---", infoX, infoY + 76, 0x666666);
        gui.drawString(font, "§8Status: ---", infoX, infoY + 88, 0x666666);

        // Bond bar placeholder
        gui.fill(infoX, infoY + 105, infoX + 200, infoY + 111, 0x44333333);
        gui.fill(infoX, infoY + 105, infoX + 1, infoY + 111, 0x44FFAA44); // 1px indicator

        // Action buttons
        int btnY = RIGHT_Y + RIGHT_H - 40;
        gui.fill(RIGHT_X + 10, btnY, RIGHT_X + 130, btnY + 20, 0x88336644);
        gui.drawCenteredString(font, "§a[SUMMON]", RIGHT_X + 70, btnY + 4, 0x88FF88);
        gui.fill(RIGHT_X + 140, btnY, RIGHT_X + 260, btnY + 20, 0x88664444);
        gui.drawCenteredString(font, "§c[DISMISS]", RIGHT_X + 200, btnY + 4, 0xFF8888);

        gui.drawCenteredString(font, "§7Pets follow you when summoned. High bond = more abilities.", centerX, height - 18, 0x555555);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() { return false; }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new PetManagementScreen());
    }
}