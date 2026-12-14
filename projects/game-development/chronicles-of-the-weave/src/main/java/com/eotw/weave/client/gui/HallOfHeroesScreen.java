package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Hall of Heroes — Server-wide achievement tracking.
 * Records Legendary+ events, boss kills, ascended players, and firsts.
 */
public class HallOfHeroesScreen extends Screen {
    public HallOfHeroesScreen() {
        super(Component.literal("Hall of Heroes"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int cx = width / 2;

        gui.drawCenteredString(font, "§l§6✦ HALL OF HEROES ✦", cx, 12, 0xFFDD44);
        gui.drawCenteredString(font, "§7The chronicles of greatness on this server", cx, 26, 0x888888);

        // Left panel — Legendary events
        gui.fill(10, 40, 210, 240, 0x88332222);
        gui.drawCenteredString(font, "§l§cLegendary Events", 110, 45, 0xFF6666);
        gui.drawCenteredString(font, "§7(no events recorded)", 110, 80, 0x666666);
        gui.drawCenteredString(font, "§7First Legendary+ kill", 110, 110, 0x555555);
        gui.drawCenteredString(font, "§7will be recorded here", 110, 122, 0x555555);

        // Center panel — Boss kills
        gui.fill(220, 40, 420, 240, 0x88223333);
        gui.drawCenteredString(font, "§l§aBoss Kills", 320, 45, 0x66FF66);
        gui.drawCenteredString(font, "§7(no bosses defeated)", 320, 80, 0x666666);
        gui.drawCenteredString(font, "§7World Boss: ---", 230, 110, 0x666666);
        gui.drawCenteredString(font, "§7Dungeon Boss: ---", 230, 124, 0x666666);
        gui.drawCenteredString(font, "§7Faction Boss: ---", 230, 138, 0x666666);
        gui.drawCenteredString(font, "§7Echo Boss: ---", 230, 152, 0x666666);

        // Right panel — Ascended players
        gui.fill(430, 40, 630, 240, 0x88222244);
        gui.drawCenteredString(font, "§l§dAscended Players", 530, 45, 0xFF88FF);
        gui.drawCenteredString(font, "§7(no one has ascended)", 530, 80, 0x666666);
        gui.drawCenteredString(font, "§7Reach level 50 +", 530, 110, 0x555555);
        gui.drawCenteredString(font, "§7all Pillars at 100", 530, 122, 0x555555);
        gui.drawCenteredString(font, "§7or kill 10 unique bosses", 530, 134, 0x555555);
        gui.drawCenteredString(font, "§7to earn your place here", 530, 146, 0x555555);

        gui.drawCenteredString(font, "§7\"Those who shape the Weave are remembered forever.\"", cx, height - 18, 0x555555);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() { return false; }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new HallOfHeroesScreen());
    }
}