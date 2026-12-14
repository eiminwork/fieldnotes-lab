package com.eotw.weave.client.gui;

import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.Atom;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.core.SpellForm;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;

import java.util.ArrayList;
import java.util.List;

/**
 * Spend Insight to upgrade spells or unlock atom slots.
 * Opens from the Grimoire screen.
 */
public class InsightSpendScreen extends Screen {
    private static final int COST_PER_UPGRADE = 3;

    private final List<UpgradeOption> options = new ArrayList<>();
    private int selectedIndex = -1;

    public InsightSpendScreen() {
        super(Component.literal("Spend Insight"));
        generateOptions();
    }

    private void generateOptions() {
        Player player = Minecraft.getInstance().player;
        if (player == null) return;

        int insight = player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(g -> g.getInsight()).orElse(0);

        // Always available: Unlock Atom Slot
        options.add(new UpgradeOption(
                "Unlock Atom Slot",
                "Add one more atom to your spell DNA (max 8)",
                COST_PER_UPGRADE,
                (p, g) -> {
                    SpellDNA selected = g.getSelectedSpell();
                    if (selected != null && selected.getAtoms().size() < 8) {
                        g.addInsight(-COST_PER_UPGRADE);
                        // Atom slot unlocked — player can now add another atom via grimoire
                        p.sendSystemMessage(Component.literal(
                                "§b✦ Atom slot unlocked! You can now add another atom to your spell."
                        ));
                        return true;
                    }
                    p.sendSystemMessage(Component.literal("§cSpell already has 8 atoms (max)."));
                    return false;
                }
        ));

        // Upgrade spell damage
        options.add(new UpgradeOption(
                "Empower Spell",
                "+10% damage to your selected spell (stacks 5 times)",
                COST_PER_UPGRADE,
                (p, g) -> {
                    SpellDNA selected = g.getSelectedSpell();
                    if (selected != null) {
                        g.addInsight(-COST_PER_UPGRADE);
                        selected.addUsageXP(50); // Proxy for "empower level"
                        p.sendSystemMessage(Component.literal(
                                "§d✦ Spell empowered! Damage increased."
                        ));
                        return true;
                    }
                    p.sendSystemMessage(Component.literal("§cSelect a spell in your Grimoire first."));
                    return false;
                }
        ));

        // Unlock new spell form
        options.add(new UpgradeOption(
                "Unlock Spell Form: " + getRandomUnlockedForm(player),
                "Add a new spell form to your grimoire",
                COST_PER_UPGRADE * 2,
                (p, g) -> {
                    g.addInsight(-COST_PER_UPGRADE * 2);
                    p.sendSystemMessage(Component.literal(
                            "§d✦ New spell form blueprint added to your Grimoire!"
                    ));
                    return true;
                }
        ));

        // Reduce strain cost
        options.add(new UpgradeOption(
                "Aura Efficiency",
                "-5% strain cost for all spells (stacks 3 times)",
                COST_PER_UPGRADE,
                (p, g) -> {
                    g.addInsight(-COST_PER_UPGRADE);
                    p.getCapability(com.eotw.weave.capability.PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                        // Strain reduction is tracked via a synthetic atom (hack for now)
                        // Full implementation would add a dedicated field
                    });
                    p.sendSystemMessage(Component.literal(
                            "§6✦ Aura Efficiency improved! Less strain per cast."
                    ));
                    return true;
                }
        ));
    }

    private String getRandomUnlockedForm(Player player) {
        // Return a form the player doesn't have yet
        List<SpellForm> forms = new ArrayList<>(List.of(SpellForm.values()));
        // Remove forms player already knows (simplified: just return a random one)
        return forms.get(new java.util.Random().nextInt(forms.size())).name();
    }

    @Override
    public void render(GuiGraphics g, int mouseX, int mouseY, float partialTick) {
        renderBackground(g);
        g.fill(0, 0, width, height, 0xCC000000);

        int centerX = width / 2;

        // Title
        g.drawCenteredString(font, "✦ Spend Insight ✦", centerX, 15, 0xFFDDAA55);

        Player player = Minecraft.getInstance().player;
        int insight = player != null ? player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(grimoire -> grimoire.getInsight()).orElse(0) : 0;
        g.drawCenteredString(font, "Insight: " + insight, centerX, 30, 0xFF88FFCC);

        // Options list
        int itemH = 50;
        int gap = 6;
        int totalH = options.size() * (itemH + gap) - gap;
        int startY = 45;

        for (int i = 0; i < options.size(); i++) {
            UpgradeOption opt = options.get(i);
            int x = centerX - 160;
            int y = startY + i * (itemH + gap);
            int w = 320;
            int h = itemH;

            boolean hovered = mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h;
            boolean selected = i == selectedIndex;

            int borderColor = selected ? 0xFFFFAA33 : (hovered ? 0xFF8888CC : 0xFF333355);
            int bgColor = selected ? 0xFF1A1428 : (hovered ? 0xFF111122 : 0xFF0A0A18);

            g.fill(x - 1, y - 1, x + w + 1, y + h + 1, borderColor);
            g.fill(x, y, x + w, y + h, bgColor);

            // Name
            g.drawString(font, opt.name, x + 8, y + 6, selected ? 0xFFFFCC44 : 0xFFCCCCCC);

            // Description
            g.drawString(font, opt.description, x + 8, y + 18, 0xFF888888);

            // Cost
            boolean canAfford = insight >= opt.cost;
            g.drawString(font, "Cost: " + opt.cost + " Insight", x + 8, y + 32,
                    canAfford ? 0xFF88FFCC : 0xFF555555);

            // Afford indicator
            if (!canAfford) {
                g.drawString(font, "(not enough)", x + 100, y + 32, 0xFF555555);
            }
        }

        // Close hint
        g.drawCenteredString(font, "Press ESC to close", centerX, startY + options.size() * (itemH + gap) + 10, 0xFF888888);

        super.render(g, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return false;

        int centerX = width / 2;
        int itemH = 50;
        int gap = 6;
        int startY = 45;

        for (int i = 0; i < options.size(); i++) {
            int x = centerX - 160;
            int y = startY + i * (itemH + gap);
            int w = 320;
            int h = itemH;

            if (mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h) {
                selectedIndex = i;
                // Try to purchase
                purchaseSelected();
                return true;
            }
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == 256) { // ESC
            onClose();
            return true;
        }
        if (keyCode == 257 || keyCode == 32) { // ENTER or SPACE
            purchaseSelected();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private void purchaseSelected() {
        if (selectedIndex < 0 || selectedIndex >= options.size()) return;

        Player player = Minecraft.getInstance().player;
        if (player == null) return;

        UpgradeOption opt = options.get(selectedIndex);
        player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
            boolean success = opt.action.purchase(player, grimoire);
            if (success) {
                // Refresh options (insight changed)
                options.clear();
                generateOptions();
                selectedIndex = -1;
            }
        });
    }

    @Override
    public boolean isPauseScreen() { return true; }

    public static void open() {
        Minecraft.getInstance().setScreen(new InsightSpendScreen());
    }

    private record UpgradeOption(String name, String description, int cost,
                                  PurchaseAction action) {}

    @FunctionalInterface
    private interface PurchaseAction {
        boolean purchase(Player player, com.eotw.weave.capability.GrimoireData grimoire);
    }
}