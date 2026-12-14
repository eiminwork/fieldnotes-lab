package com.eotw.weave.client.gui;

import com.eotw.weave.capability.GrimoireData;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.Composite;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.SelectSpellC2SPacket;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import static com.eotw.weave.client.gui.InsightSpendScreen.open;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class GrimoireScreen extends Screen {
    private static final ResourceLocation BACKGROUND = new ResourceLocation("weave", "textures/gui/grimoire_bg.png");

    private enum Tab { SPELLS, COMPOSITES }
    private Tab activeTab = Tab.SPELLS;

    public GrimoireScreen() {
        super(Component.translatable("weave.grimoire.title"));
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        gui.blit(BACKGROUND, 0, 0, 0, 0, width, height, width, height);

        int centerX = width / 2;

        // Title
        gui.drawCenteredString(font, "✦ Grimoire ✦", centerX, 20, 0xFFDDAA55);

        // Tabs
        int tabW = 80, tabH = 20;
        int tabY = 40;
        int tabX1 = centerX - tabW - 10;
        int tabX2 = centerX + 10;

        boolean hoverSpell = mouseX >= tabX1 && mouseX <= tabX1 + tabW && mouseY >= tabY && mouseY <= tabY + tabH;
        int spellColor = (activeTab == Tab.SPELLS) ? 0xFFAAFF88 : (hoverSpell ? 0xFF8888FF : 0xFF444466);
        gui.fill(tabX1, tabY, tabX1 + tabW, tabY + tabH, spellColor);
        gui.drawCenteredString(font, "Spells", tabX1 + tabW/2, tabY + 5, 0xFFFFFF);

        boolean hoverComp = mouseX >= tabX2 && mouseX <= tabX2 + tabW && mouseY >= tabY && mouseY <= tabY + tabH;
        int compColor = (activeTab == Tab.COMPOSITES) ? 0xFFAAFF88 : (hoverComp ? 0xFF8888FF : 0xFF444466);
        gui.fill(tabX2, tabY, tabX2 + tabW, tabY + tabH, compColor);
        gui.drawCenteredString(font, "Composites", tabX2 + tabW/2, tabY + 5, 0xFFFFFF);

        // Content area
        int contentX = 30, contentY = 70, contentW = width - 60, contentH = height - 120;
        gui.fill(contentX - 2, contentY - 2, contentX + contentW + 2, contentY + contentH + 2, 0xFF333355);
        gui.fill(contentX, contentY, contentX + contentW, contentY + contentH, 0xCC111122);

        if (minecraft != null && minecraft.player != null) {
            minecraft.player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                if (activeTab == Tab.SPELLS) {
                    renderSpellsTab(gui, grimoire, contentX, contentY, contentW, contentH, mouseX, mouseY);
                } else {
                    renderCompositesTab(gui, grimoire, contentX, contentY, contentW, contentH);
                }
            });
        }

        // Footer
        if (minecraft != null && minecraft.player != null) {
            minecraft.player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(g -> {
                gui.drawString(font, "Insight: " + g.getInsight(), 10, height - 25, 0xCCCCFF);
            });
        }

        // Insight spend button
        int insightBtnW = 100, insightBtnH = 18;
        int insightBtnX = width - insightBtnW - 10;
        int insightBtnY = height - 25;
        boolean overInsightBtn = mouseX >= insightBtnX && mouseX <= insightBtnX + insightBtnW &&
                mouseY >= insightBtnY && mouseY <= insightBtnY + insightBtnH;
        gui.fill(insightBtnX, insightBtnY, insightBtnX + insightBtnW, insightBtnY + insightBtnH, 0xFF111111);
        gui.fill(insightBtnX + 1, insightBtnY + 1, insightBtnX + insightBtnW - 1, insightBtnY + insightBtnH - 1,
                overInsightBtn ? 0xFFFFAA33 : 0xFF886622);
        gui.drawCenteredString(font, "Spend Insight", insightBtnX + insightBtnW / 2, insightBtnY + 5, 0xFF000000);

        gui.drawString(font, "ESC to close · Click spell to select", 10, height - 10, 0x888888);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    private void renderSpellsTab(GuiGraphics gui, GrimoireData grimoire, int x, int y, int w, int h, int mouseX, int mouseY) {
        List<SpellDNA> spells = grimoire.getKnownSpells();
        if (spells.isEmpty()) {
            gui.drawCenteredString(font, "No spells forged yet.", x + w/2, y + h/2 - 10, 0x888888);
            return;
        }

        int lineHeight = 14;
        int maxVisible = h / lineHeight - 1;
        int start = 0;
        int end = Math.min(spells.size(), start + maxVisible);

        for (int i = start; i < end; i++) {
            SpellDNA dna = spells.get(i);
            String label = i + ": " + dna.getForm() + " (" + dna.getBehavior() + ") Circle " + dna.getCircle();
            int colY = y + 4 + (i - start) * lineHeight;

            boolean isSelected = dna == grimoire.getSelectedSpell();
            boolean isHovered = mouseX >= x + 4 && mouseX <= x + w - 4 && mouseY >= colY && mouseY <= colY + lineHeight;

            if (isSelected) {
                gui.fill(x + 2, colY - 2, x + w - 2, colY + lineHeight + 2, 0x66FFAA00);
            }
            if (isHovered) {
                gui.fill(x + 2, colY - 2, x + w - 2, colY + lineHeight + 2, 0x44FFFFFF);
            }

            int color = isSelected ? 0xFFFFAA44 : (isHovered ? 0xFFFFFF66 : 0xCCCCCC);
            gui.drawString(font, label, x + 8, colY, color);

            // XP bar
            int xp = dna.getUsageXP();
            int barW = 40, barX = x + w - barW - 8, barY2 = colY + 2;
            gui.fill(barX, barY2, barX + barW, barY2 + 10, 0x44000000);
            int xpLevel = Math.min(xp, 1500);
            int filled = (int)((float)xpLevel / 1500 * barW);
            gui.fill(barX, barY2, barX + filled, barY2 + 10, 0x88AAFFAA);
            gui.drawString(font, "XP", barX + barW + 4, colY + 1, 0x888888);
        }
    }

    private void renderCompositesTab(GuiGraphics gui, GrimoireData grimoire, int x, int y, int w, int h) {
        Set<Composite> comps = grimoire.getDiscoveredComposites();
        if (comps.isEmpty()) {
            gui.drawCenteredString(font, "No composites discovered yet.", x + w/2, y + h/2 - 10, 0x888888);
            gui.drawCenteredString(font, "Raise two atoms above 60% fluency.", x + w/2, y + h/2 + 10, 0x666666);
            return;
        }

        int lineHeight = 13, row = 0, col = 0, maxCols = 2;
        int cellW = (w - 20) / maxCols;
        for (Composite comp : comps) {
            int cx = x + 8 + col * cellW;
            int cy = y + 6 + row * lineHeight;
            String text = comp.getDisplayName() + " (" + comp.getBonusEffect() + ")";
            gui.drawString(font, text, cx, cy, 0xAAFFAA);
            col++;
            if (col >= maxCols) { col = 0; row++; }
        }
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);

        // Insight spend button
        int insightBtnW = 100, insightBtnH = 18;
        int insightBtnX = width - insightBtnW - 10;
        int insightBtnY = height - 25;
        if (mouseX >= insightBtnX && mouseX <= insightBtnX + insightBtnW &&
            mouseY >= insightBtnY && mouseY <= insightBtnY + insightBtnH) {
            open();
            return true;
        }

        // Tab clicks
        int centerX = width / 2;
        int tabW = 80, tabH = 20, tabY = 40;
        int tabX1 = centerX - tabW - 10;
        int tabX2 = centerX + 10;
        if (mouseX >= tabX1 && mouseX <= tabX1 + tabW && mouseY >= tabY && mouseY <= tabY + tabH) {
            activeTab = Tab.SPELLS;
            return true;
        }
        if (mouseX >= tabX2 && mouseX <= tabX2 + tabW && mouseY >= tabY && mouseY <= tabY + tabH) {
            activeTab = Tab.COMPOSITES;
            return true;
        }

        // Spell selection
        if (activeTab == Tab.SPELLS && minecraft != null && minecraft.player != null) {
            minecraft.player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                List<SpellDNA> spells = grimoire.getKnownSpells();
                if (spells.isEmpty()) return;

                int contentX = 30, contentY = 70, contentW = width - 60, contentH = height - 120;
                int lineHeight = 14;
                int maxVisible = contentH / lineHeight - 1;
                int start = 0, end = Math.min(spells.size(), start + maxVisible);

                for (int i = start; i < end; i++) {
                    int colY = contentY + 4 + (i - start) * lineHeight;
                    if (mouseX >= contentX + 4 && mouseX <= contentX + contentW - 4 &&
                        mouseY >= colY && mouseY <= colY + lineHeight) {
                        NetworkHandler.sendToServer(new SelectSpellC2SPacket(i));
                        grimoire.setSelectedSpell(spells.get(i));
                        break;
                    }
                }
            });
            return true;
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean isPauseScreen() { return false; }
}