package com.eotw.weave.client.gui;

import com.eotw.weave.core.Race;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.RaceSelectC2SPacket;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;

import java.util.List;

/**
 * Compact race selection UI — fits on any screen.
 * Click a card to select, press ENTER or click button to confirm.
 */
public class RaceSelectionScreen extends Screen {
    private static final ResourceLocation BG_TEXTURE =
            new ResourceLocation("weave", "textures/gui/race_selection_bg.png");

    private final List<Race> races;
    private int selectedIndex = -1;
    private int scrollOffset = 0;
    private float animTick = 0f;

    // Very compact layout
    private static final int CARD_W = 110;
    private static final int CARD_H = 100;
    private static final int CARD_GAP = 6;
    private static final int MAX_VISIBLE_ROWS = 3;

    public RaceSelectionScreen(List<Race> races) {
        super(Component.literal("Choose Your Blood"));
        this.races = races;
    }

    @Override
    public boolean isPauseScreen() { return true; }

    @Override
    public boolean shouldCloseOnEsc() { return false; }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        animTick += partialTick;

        // Background
        RenderSystem.setShaderColor(1f, 1f, 1f, 1f);
        g.blit(BG_TEXTURE, 0, 0, 0, 0, this.width, this.height, this.width, this.height);
        g.fill(0, 0, this.width, this.height, 0x99000000);

        // Responsive: 2-4 cards per row based on screen width
        int screenW = this.width;
        int cardsPerRow = screenW < 500 ? 2 : (screenW < 800 ? 3 : 4);
        int cardW = Math.min(CARD_W, (screenW - (cardsPerRow + 1) * CARD_GAP) / cardsPerRow);
        int cardH = (int) (cardW * 0.9f);

        int totalCards = races.size();
        int totalRows = (int) Math.ceil((double) totalCards / cardsPerRow);
        int visibleRows = Math.min(MAX_VISIBLE_ROWS, totalRows);
        int maxScroll = Math.max(0, totalRows - MAX_VISIBLE_ROWS);

        int totalWidth = cardsPerRow * (cardW + CARD_GAP) - CARD_GAP;
        int startX = (this.width - totalWidth) / 2;
        int startY = 35;

        // Title (small)
        g.drawCenteredString(this.font, "Choose Your Blood", this.width / 2, 12, 0xFFDDAA55);
        g.drawCenteredString(this.font,
                "Select a race, then press ENTER", this.width / 2, 24, 0xFF888888);

        // Draw cards
        for (int i = 0; i < totalCards; i++) {
            int row = i / cardsPerRow;
            int col = i % cardsPerRow;
            int x = startX + col * (cardW + CARD_GAP);
            int y = startY + (row - scrollOffset) * (cardH + CARD_GAP);

            if (row < scrollOffset || row >= scrollOffset + MAX_VISIBLE_ROWS) continue;

            boolean isSelected = (i == selectedIndex);
            boolean isHovered = mouseX >= x && mouseX <= x + cardW &&
                    mouseY >= y && mouseY <= y + cardH;

            int yOff = isSelected ? (int)(Math.sin(animTick * 0.07f) * 2) - 3 : 0;
            renderCard(g, races.get(i), x, y + yOff, cardW, cardH, isSelected, isHovered);
        }

        // Scroll indicators
        if (scrollOffset > 0) {
            g.drawString(this.font, "\u25b2", this.width / 2 - 4, startY - 10, 0x88FFFFFF);
        }
        if (scrollOffset < maxScroll) {
            g.drawString(this.font, "\u25bc", this.width / 2 - 4,
                    startY + visibleRows * (cardH + CARD_GAP) + 4, 0x88FFFFFF);
        }

        // Confirm button (always visible, compact)
        int btnW = Math.min(160, this.width - 20);
        int btnX = (this.width - btnW) / 2;
        int btnY = startY + visibleRows * (cardH + CARD_GAP) + 8;
        boolean canConfirm = selectedIndex >= 0;
        boolean overBtn = canConfirm && mouseX >= btnX && mouseX <= btnX + btnW &&
                mouseY >= btnY && mouseY <= btnY + 18;

        int btnColor = canConfirm ? (overBtn ? 0xFFFFAA33 : 0xFF886622) : 0xFF444444;
        g.fill(btnX, btnY, btnX + btnW, btnY + 18, 0xFF111111);
        g.fill(btnX + 1, btnY + 1, btnX + btnW - 1, btnY + 17, btnColor);
        g.drawCenteredString(this.font,
                canConfirm ? "Become " + races.get(selectedIndex).getDisplayName() : "Select a race",
                btnX + btnW / 2, btnY + 5, canConfirm ? 0xFF000000 : 0xFF888888);

        super.render(g, mouseX, mouseY, partialTick);
    }

    private void renderCard(GuiGraphics g, Race race, int x, int y, int w, int h,
                            boolean selected, boolean hovered) {
        int border = selected ? 0xFFFFAA33 : (hovered ? 0xFF8888CC : 0xFF333355);
        int bg = selected ? 0xFF1A1428 : (hovered ? 0xFF111122 : 0xFF0A0A18);

        g.fill(x - 1, y - 1, x + w + 1, y + h + 1, border);
        g.fill(x, y, x + w, y + h, bg);

        // Race name (centered, small)
        int nameColor = selected ? 0xFFFFCC44 : (hovered ? 0xFFCCCCFF : 0xFF9999BB);
        g.drawCenteredString(this.font, race.getDisplayName(), x + w / 2, y + 4, nameColor);

        // Compact atom bonuses
        int textY = y + 14;
        for (Race.AtomBonus bonus : race.getAtomBonuses()) {
            int atomColor = bonus.atom().getColorHex() | 0xFF000000;
            String line = "+" + (int)(bonus.bonus() * 100) + "% " + bonus.atom().getDisplayName();
            g.drawString(this.font, line, x + 4, textY, atomColor, false);
            textY += 8;
        }

        // Compact atom caps
        textY += 1;
        for (Race.AtomCap cap : race.getAtomCaps()) {
            String line = "\u2193 " + cap.atom().getDisplayName();
            g.drawString(this.font, line, x + 4, textY, 0xFF775555, false);
            textY += 8;
        }

        // Trait (compact)
        textY += 3;
        g.drawString(this.font, "\u2726 " + race.getTraitName(), x + 4, textY, 0xFF88FFCC, false);
        textY += 8;

        // Trait description (very compact word wrap)
        String desc = race.getTraitDescription();
        String[] words = desc.split(" ");
        StringBuilder line = new StringBuilder();
        for (String word : words) {
            if (this.font.width(line + word) > w - 8) {
                g.drawString(this.font, line.toString().trim(), x + 4, textY, 0xFF666688, false);
                textY += 7;
                line = new StringBuilder();
            }
            line.append(word).append(" ");
        }
        if (!line.isEmpty()) {
            g.drawString(this.font, line.toString().trim(), x + 4, textY, 0xFF666688, false);
        }
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return false;

        int screenW = this.width;
        int cardsPerRow = screenW < 500 ? 2 : (screenW < 800 ? 3 : 4);
        int cardW = Math.min(CARD_W, (screenW - (cardsPerRow + 1) * CARD_GAP) / cardsPerRow);
        int cardH = (int) (cardW * 0.9f);

        int totalCards = races.size();
        int totalRows = (int) Math.ceil((double) totalCards / cardsPerRow);
        int totalWidth = cardsPerRow * (cardW + CARD_GAP) - CARD_GAP;
        int startX = (this.width - totalWidth) / 2;
        int startY = 35;

        // Card click
        for (int i = 0; i < totalCards; i++) {
            int row = i / cardsPerRow;
            int col = i % cardsPerRow;
            int x = startX + col * (cardW + CARD_GAP);
            int y = startY + (row - scrollOffset) * (cardH + CARD_GAP);

            if (row < scrollOffset || row >= scrollOffset + MAX_VISIBLE_ROWS) continue;

            if (mouseX >= x && mouseX <= x + cardW &&
                mouseY >= y && mouseY <= y + cardH) {
                selectedIndex = i;
                return true;
            }
        }

        // Button click
        if (selectedIndex >= 0) {
            int btnW = Math.min(160, this.width - 20);
            int btnX = (this.width - btnW) / 2;
            int btnY = startY + Math.min(MAX_VISIBLE_ROWS, totalRows) * (cardH + CARD_GAP) + 8;
            if (mouseX >= btnX && mouseX <= btnX + btnW &&
                mouseY >= btnY && mouseY <= btnY + 18) {
                confirmSelection();
                return true;
            }
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double delta) {
        int screenW = this.width;
        int cardsPerRow = screenW < 500 ? 2 : (screenW < 800 ? 3 : 4);
        int totalCards = races.size();
        int totalRows = (int) Math.ceil((double) totalCards / cardsPerRow);
        int maxScroll = Math.max(0, totalRows - MAX_VISIBLE_ROWS);
        scrollOffset = Math.max(0, Math.min(maxScroll, scrollOffset - (int) delta));
        return true;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        // Enter or Space to confirm
        if ((keyCode == 257 || keyCode == 32) && selectedIndex >= 0) { // ENTER or SPACE
            confirmSelection();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private void confirmSelection() {
        Race chosen = races.get(selectedIndex);
        NetworkHandler.sendToServer(new RaceSelectC2SPacket(chosen));
        this.onClose();
    }
}