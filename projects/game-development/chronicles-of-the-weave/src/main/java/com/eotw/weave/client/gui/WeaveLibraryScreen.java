package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Weave Library — Tome study interface.
 * Place found tomes here to study them and unlock new forms/behaviors.
 */
public class WeaveLibraryScreen extends Screen {

    private static final int PANEL_X = 10;
    private static final int PANEL_Y = 30;
    private static final int PANEL_W = 120;
    private static final int PANEL_H = 200;
    private static final int MAIN_X = 140;
    private static final int MAIN_Y = 30;
    private static final int MAIN_W = 300;
    private static final int MAIN_H = 200;

    public WeaveLibraryScreen() {
        super(Component.literal("Weave Library"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int centerX = width / 2;
        int centerY = height / 2;

        // Title
        gui.drawCenteredString(font, "§l§d✦ WEAVE LIBRARY ✦", centerX, 12, 0xDDAAFF);

        // Left panel — tome list
        gui.fill(PANEL_X, PANEL_Y, PANEL_X + PANEL_W, PANEL_Y + PANEL_H, 0x88333344);
        gui.drawCenteredString(font, "§lSPELL TOMES", PANEL_X + PANEL_W/2, PANEL_Y + 8, 0xCCAAFF);
        gui.drawCenteredString(font, "§7(no tomes yet)", PANEL_X + PANEL_W/2, PANEL_Y + 40, 0x666666);

        // Right panel — study info
        gui.fill(MAIN_X, MAIN_Y, MAIN_X + MAIN_W, MAIN_Y + MAIN_H, 0x88334455);
        gui.drawCenteredString(font, "§lSTUDY DESK", MAIN_X + MAIN_W/2, MAIN_Y + 8, 0xAACCFF);

        // Status info
        int infoX = MAIN_X + 15;
        int infoY = MAIN_Y + 35;

        gui.drawString(font, "§7Select a tome from the left", infoX, infoY, 0x666666);
        gui.drawString(font, "§7panel to begin studying.", infoX, infoY + 12, 0x666666);
        gui.drawString(font, "", infoX, infoY + 30, 0x666666);
        gui.drawString(font, "§7Knowledge Progress:", infoX, infoY + 42, 0x888888);
        gui.drawString(font, "§8  Forms: 0/30 learned", infoX, infoY + 56, 0x555555);
        gui.drawString(font, "§8  Behaviors: 0/22 learned", infoX, infoY + 68, 0x555555);
        gui.drawString(font, "§8  Insights: 0 spent", infoX, infoY + 80, 0x555555);

        // Study slot
        gui.fill(infoX, infoY + 100, infoX + 200, infoY + 160, 0x44222244);
        gui.drawCenteredString(font, "§7Drag a tome here to study", infoX + 100, infoY + 120, 0x666666);
        gui.drawCenteredString(font, "§7or click one from the list", infoX + 100, infoY + 134, 0x555555);

        // Bottom bar
        gui.drawCenteredString(font, "Tomens can also be shared with other players in colonies", centerX, height - 20, 0x555555);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new WeaveLibraryScreen());
    }
}