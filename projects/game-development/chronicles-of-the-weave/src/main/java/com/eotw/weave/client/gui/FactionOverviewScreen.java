package com.eotw.weave.client.gui;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/**
 * Faction Overview Screen — shows all 6 major factions, reputation tiers,
 * faction bonuses, and active faction status.
 */
public class FactionOverviewScreen extends Screen {
    private static final int CARD_W = 140;
    private static final int CARD_H = 80;
    private static final int CARD_GAP = 10;
    private static final int START_X = 15;
    private static final int START_Y = 40;

    // 6 Major factions with their colors and info
    private static final FactionInfo[] FACTIONS = {
        new FactionInfo("Iron Concord", "Mountains", 0xFFAA44, "+20% armor craft"),
        new FactionInfo("Sylvan Court", "Forests", 0x44FF44, "+20% taming speed"),
        new FactionInfo("Karak-Thal", "Caves", 0x44AAFF, "+20% crystal affinity"),
        new FactionInfo("Sunken Throne", "Oceans", 0x4488CC, "+20% aquatic affinity"),
        new FactionInfo("Ash-Horn Alliance", "Volcano", 0xFF6644, "+20% fire damage"),
        new FactionInfo("Spire of Whispers", "End/Highlands", 0xCC88FF, "+20% cooldown reduction"),
    };

    private record FactionInfo(String name, String biome, int color, String bonus) {}

    public FactionOverviewScreen() {
        super(Component.literal("Factions"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int centerX = width / 2;

        gui.drawCenteredString(font, "§l§6✦ FACTIONS OF THE WEAVE ✦", centerX, 12, 0xFFCC44);

        // Render 6 faction cards in a 2x3 grid
        for (int i = 0; i < FACTIONS.length; i++) {
            FactionInfo f = FACTIONS[i];
            int col = i % 3;
            int row = i / 3;
            int x = START_X + col * (CARD_W + CARD_GAP);
            int y = START_Y + row * (CARD_H + CARD_GAP);

            // Card background
            gui.fill(x, y, x + CARD_W, y + CARD_H, 0xCC222244);
            
            // Color stripe at top
            gui.fill(x, y, x + CARD_W, y + 4, 0xFF000000 | f.color());

            // Faction name
            gui.drawString(font, "§l" + f.name(), x + 6, y + 10, f.color());
            
            // Biome
            gui.drawString(font, "§7" + f.biome(), x + 6, y + 26, 0x888888);
            
            // Reputation tier (placeholder — reads from capability)
            gui.drawString(font, "§8Rep: Unknown", x + 6, y + 40, 0x666666);
            
            // Exalted bonus
            gui.drawString(font, "§6" + f.bonus(), x + 6, y + 56, 0xFFAA44);

            // Hover highlight
            if (mouseX >= x && mouseX <= x + CARD_W && mouseY >= y && mouseY <= y + CARD_H) {
                gui.fill(x, y, x + CARD_W, y + CARD_H, 0x44FFFFFF);
            }
        }

        // Reputation legend at bottom
        int legendY = START_Y + 2 * (CARD_H + CARD_GAP) + 10;
        gui.drawCenteredString(font, "§7Reputation Tiers:", centerX, legendY, 0x888888);
        gui.drawCenteredString(font, "§8Stranger(0) → Known(100) → Friendly(500) → Honoured(2000) → Exalted(10000)", centerX, legendY + 14, 0x666666);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean isPauseScreen() { return false; }

    public static void open() {
        net.minecraft.client.Minecraft.getInstance().setScreen(new FactionOverviewScreen());
    }
}