package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * NPC Companion Screen — View companion stats, personality, equipment, and commands.
 * Companions are recruited through Destiny Quests found in the world.
 */
public class NPCCompanionScreen extends Screen {
    public NPCCompanionScreen() {
        super(Component.literal("Companions"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int cx = width / 2;

        gui.drawCenteredString(font, "§l§a✦ NPC COMPANIONS ✦", cx, 12, 0x66FF66);

        // Left panel — companion list
        gui.fill(10, 30, 130, 240, 0x88223322);
        gui.drawCenteredString(font, "§lYOUR COMPANY", 70, 35, 0x88FF88);
        gui.drawCenteredString(font, "§7(no companions)", 70, 70, 0x666666);
        gui.drawCenteredString(font, "§7Recruit NPCs by", 70, 86, 0x555555);
        gui.drawCenteredString(font, "§7completing their", 70, 98, 0x555555);
        gui.drawCenteredString(font, "§7Destiny Quests", 70, 110, 0x555555);

        // Right panel — companion details
        gui.fill(140, 30, 430, 240, 0x88333344);
        gui.drawString(font, "§l§eCompanion Details", 150, 38, 0xFFCC88);
        gui.drawString(font, "§7Select a companion from the left panel", 150, 58, 0x666666);

        // Stats section
        int statY = 82;
        gui.drawString(font, "§8Name: ---", 150, statY, 0x666666);
        gui.drawString(font, "§8Talent: --- (Common)", 150, statY + 12, 0x666666);
        gui.drawString(font, "§8Class: ---", 150, statY + 24, 0x666666);
        gui.drawString(font, "§8HP: ---/---", 150, statY + 36, 0x666666);
        gui.drawString(font, "§8Spells: 0", 150, statY + 48, 0x666666);

        // Personality
        gui.drawString(font, "§lPersonality", 150, statY + 68, 0x88AAFF);
        gui.drawString(font, "§8Altruism ███░░░░░░ 30%", 150, statY + 82, 0x666666);
        gui.drawString(font, "§8Curiosity ███░░░░░░ 30%", 150, statY + 94, 0x666666);
        gui.drawString(font, "§8Loyalty ███████░░░ 70%", 150, statY + 106, 0x666666);

        // Commands
        int cmdY = 210;
        gui.fill(150, cmdY, 230, cmdY + 18, 0x88336644);
        gui.drawCenteredString(font, "§a[FOLLOW]", 190, cmdY + 3, 0x88FF88);
        gui.fill(240, cmdY, 320, cmdY + 18, 0x88664444);
        gui.drawCenteredString(font, "§c[WAIT]", 280, cmdY + 3, 0xFF8888);
        gui.fill(330, cmdY, 410, cmdY + 18, 0x88444466);
        gui.drawCenteredString(font, "§d[ATTACK]", 370, cmdY + 3, 0xAA88FF);

        gui.drawCenteredString(font, "§7Companions level up by surviving and gaining experience.", cx, height - 18, 0x555555);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() { return false; }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new NPCCompanionScreen());
    }
}