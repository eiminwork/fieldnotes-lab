package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Martial Art Creator — Build custom combat combos.
 * Requires 100% weapon mastery to unlock.
 * Choose: Stance, 3-5 moves, finisher, name.
 */
public class MartialArtCreatorScreen extends Screen {
    private String comboName = "My Combo";
    private int selectedStance = 0;
    private int selectedMoves = 3;
    private int selectedFinisher = 0;
    private int moveCount = 3;

    private static final String[] STANCES = {
        "Aggressive", "Defensive", "Balanced", "Evasive",
        "Berserker", "Guardian", "Assassin", "Dancer",
        "Iron Body", "Flow", "Tempest", "Sentinel"
    };

    private static final String[] FINISHERS = {
        "Crescent Wave", "Piercing Wind", "Ground Breaker",
        "Rising Phoenix", "Shadow Chain", "Blade Barrier", "Mortal Strike"
    };

    public MartialArtCreatorScreen() {
        super(Component.literal("Martial Art Creator"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int cx = width / 2;

        gui.drawCenteredString(font, "§l§c✦ MARTIAL ART CREATOR ✦", cx, 12, 0xFF6644);
        gui.drawCenteredString(font, "§7Unlocked at 100% weapon mastery", cx, 26, 0x666666);

        // Name input area
        gui.fill(cx - 150, 40, cx + 150, 60, 0x88333333);
        gui.drawCenteredString(font, "§lName: §f" + comboName, cx, 48, 0xFFFFFF);

        // Stance selection
        int startY = 70;
        gui.drawString(font, "§lStance:", cx - 150, startY, 0xFFAA44);
        for (int i = 0; i < 4; i++) {
            int idx = selectedStance / 4 * 4 + i;
            if (idx >= STANCES.length) break;
            int x = cx - 150 + i * 75;
            int y = startY + 14;
            boolean hover = mouseX >= x && mouseX <= x + 70 && mouseY >= y && mouseY <= y + 16;
            int bg = (idx == selectedStance) ? 0x88FF6644 : (hover ? 0x88444444 : 0x88333333);
            gui.fill(x, y, x + 70, y + 16, bg);
            gui.drawCenteredString(font, STANCES[idx], x + 35, y + 3, idx == selectedStance ? 0xFFFFAA : 0x888888);
        }

        // Move count selector
        startY += 40;
        gui.drawString(font, "§lMoves: §f" + moveCount + " (3-5)", cx - 150, startY, 0xFFAA44);
        gui.fill(cx - 150, startY + 14, cx - 50, startY + 30, 0x88333333);
        gui.drawCenteredString(font, "§a[-]", cx - 130, startY + 16, 0x88FF88);
        gui.fill(cx - 40, startY + 14, cx + 60, startY + 30, 0x88333333);
        gui.drawCenteredString(font, "§a[+]", cx + 10, startY + 16, 0x88FF88);

        // Finisher selection
        startY += 30;
        gui.drawString(font, "§lFinisher:", cx - 150, startY, 0xFFAA44);
        for (int i = 0; i < 4; i++) {
            if (i >= FINISHERS.length) break;
            int x = cx - 150;
            int y = startY + 14 + i * 14;
            gui.drawString(font, (i == selectedFinisher ? "§e▶ " : "§7  ") + FINISHERS[i], x, y, 0xCCCCCC);
        }

        // Combo preview
        int previewY = startY + 80;
        gui.fill(cx - 150, previewY, cx + 150, previewY + 60, 0x88332222);
        gui.drawCenteredString(font, "§lCombo Preview", cx, previewY + 6, 0xFF8866);
        gui.drawCenteredString(font, "§7" + STANCES[selectedStance] + " Stance", cx, previewY + 22, 0xAAAAAA);
        gui.drawCenteredString(font, "§7" + moveCount + " moves → " + FINISHERS[selectedFinisher], cx, previewY + 36, 0xAAAAAA);
        gui.drawCenteredString(font, "§8Combo Multiplier: ×" + String.format("%.2f", 1.0f + moveCount * 0.05f), cx, previewY + 50, 0x666666);

        // Save button
        int btnY = height - 40;
        gui.fill(cx - 80, btnY, cx + 80, btnY + 24, 0x88664433);
        gui.drawCenteredString(font, "§l[ SAVE COMBO ]", cx, btnY + 6, 0xFFAA66);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() { return false; }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new MartialArtCreatorScreen());
    }
}