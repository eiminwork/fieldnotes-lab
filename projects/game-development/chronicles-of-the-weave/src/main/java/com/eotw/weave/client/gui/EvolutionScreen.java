package com.eotw.weave.client.gui;

import com.eotw.weave.capability.PlayerEvolutionProvider;
import com.eotw.weave.core.Atom;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Evolution Event screen — shown when player crosses an evolution point threshold.
 * Displays 4 random path options from the pool. Player picks one permanently.
 */
public class EvolutionScreen extends Screen {
    private static final Random RANDOM = new Random();

    private final List<EvolutionPath> options = new ArrayList<>();
    private int selectedIndex = -1;
    private boolean confirmed = false;

    public EvolutionScreen() {
        super(Component.literal("Evolution — Choose Your Path"));
        generateOptions();
    }

    private void generateOptions() {
        // Always available
        options.add(new EvolutionPath(
                "Path of Strength",
                "+5% flat damage, +2 armour, +5% attack speed",
                "strength"
        ));

        // Check player conditions for other paths
        Player player = Minecraft.getInstance().player;
        if (player != null) {
            // Path of the Weave — only if player has mana heart (has cast spells)
            player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
                if (evo.getEvoPoints() > 50) {
                    options.add(new EvolutionPath(
                            "Path of the Weave",
                            "+10% mana pool, +0.02 to all atoms",
                            "weave"
                    ));
                }
            });

            // Path of Aura — only if aura is awakened
            player.getCapability(com.eotw.weave.capability.PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
                if (aura.isAwakened()) {
                    options.add(new EvolutionPath(
                            "Path of Aura",
                            "+15% aura pool, +10% strain gain",
                            "aura"
                    ));
                }
            });

            // Path of [Dominant Atom] — based on highest atom
            player.getCapability(com.eotw.weave.capability.PlayerAtomProvider.PLAYER_ATOM).ifPresent(atoms -> {
                Atom dominant = atoms.getAtomFluencies().entrySet().stream()
                        .max(java.util.Map.Entry.comparingByValue())
                        .map(java.util.Map.Entry::getKey)
                        .orElse(null);
                if (dominant != null && atoms.getFluency(dominant) > 0.3f) {
                    options.add(new EvolutionPath(
                            "Path of " + dominant.getDisplayName(),
                            "+0.08 " + dominant.getDisplayName() + " fluency, +20% chance of bonus trait",
                            "atom_" + dominant.name()
                    ));
                }
            });
        }

        // Fill remaining slots with generic paths
        while (options.size() < 4) {
            options.add(new EvolutionPath(
                    "Path of Legacy",
                    "+10% faction reputation gain, +1 colony building speed",
                    "legacy"
            ));
        }

        // Shuffle and take 4
        while (options.size() > 4) {
            options.remove(RANDOM.nextInt(options.size()));
        }
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        gui.fill(0, 0, width, height, 0xCC000000);

        int centerX = width / 2;

        // Title
        gui.drawCenteredString(font, "✦ Evolution Available ✦", centerX, 20, 0xFFDDAA55);
        gui.drawCenteredString(font, "Choose your path permanently", centerX, 35, 0xFF888888);

        // Path cards
        int cardW = 200;
        int cardH = 80;
        int gap = 10;
        int totalH = options.size() * (cardH + gap) - gap;
        int startY = (height - totalH) / 2;

        for (int i = 0; i < options.size(); i++) {
            EvolutionPath path = options.get(i);
            int x = centerX - cardW / 2;
            int y = startY + i * (cardH + gap);

            boolean hovered = mouseX >= x && mouseX <= x + cardW && mouseY >= y && mouseY <= y + cardH;
            boolean selected = i == selectedIndex;

            int borderColor = selected ? 0xFFFFAA33 : (hovered ? 0xFF8888CC : 0xFF333355);
            int bgColor = selected ? 0xFF1A1428 : (hovered ? 0xFF111122 : 0xFF0A0A18);

            gui.fill(x - 1, y - 1, x + cardW + 1, y + cardH + 1, borderColor);
            gui.fill(x, y, x + cardW, y + cardH, bgColor);

            gui.drawString(font, path.name, x + 8, y + 8, selected ? 0xFFFFCC44 : 0xFFCCCCCC);
            gui.drawWordWrap(font, Component.literal(path.description), x + 8, y + 24, cardW - 16, 0xFF888888);
        }

        // Confirm button
        if (selectedIndex >= 0 && !confirmed) {
            int btnW = 120;
            int btnX = centerX - btnW / 2;
            int btnY = startY + options.size() * (cardH + gap) + 10;

            boolean overBtn = mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + 22;
            int btnColor = overBtn ? 0xFFFFAA33 : 0xFF886622;

            gui.fill(btnX, btnY, btnX + btnW, btnY + 22, 0xFF111111);
            gui.fill(btnX + 1, btnY + 1, btnX + btnW - 1, btnY + 21, btnColor);
            gui.drawCenteredString(font, "Confirm", btnX + btnW / 2, btnY + 7, 0xFF000000);
        }

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return false;

        int cardW = 200;
        int cardH = 80;
        int gap = 10;
        int totalH = options.size() * (cardH + gap) - gap;
        int startY = (height - totalH) / 2;
        int centerX = width / 2;

        // Card clicks
        for (int i = 0; i < options.size(); i++) {
            int x = centerX - cardW / 2;
            int y = startY + i * (cardH + gap);
            if (mouseX >= x && mouseX <= x + cardW && mouseY >= y && mouseY <= y + cardH) {
                selectedIndex = i;
                return true;
            }
        }

        // Confirm button
        if (selectedIndex >= 0 && !confirmed) {
            int btnW = 120;
            int btnX = centerX - btnW / 2;
            int btnY = startY + options.size() * (cardH + gap) + 10;
            if (mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + 22) {
                confirmSelection();
                return true;
            }
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    private void confirmSelection() {
        if (selectedIndex < 0 || selectedIndex >= options.size()) return;
        confirmed = true;

        EvolutionPath chosen = options.get(selectedIndex);
        Player player = Minecraft.getInstance().player;
        if (player == null) return;

        // Apply the path
        player.getCapability(PlayerEvolutionProvider.PLAYER_EVOLUTION).ifPresent(evo -> {
            evo.addPath(chosen.id);
        });

        // Send to server
        com.eotw.weave.network.NetworkHandler.sendToServer(
                new com.eotw.weave.network.packet.EvolutionChoiceC2SPacket(chosen.id)
        );

        player.displayClientMessage(Component.literal(
                "§b✦ You have chosen the " + chosen.name + "!"
        ), false);

        onClose();
    }

    @Override
    public boolean isPauseScreen() { return true; }
    @Override
    public boolean shouldCloseOnEsc() { return false; }

    public static void open() {
        Minecraft.getInstance().setScreen(new EvolutionScreen());
    }

    private record EvolutionPath(String name, String description, String id) {}
}