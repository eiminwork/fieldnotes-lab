package com.eotw.weave.client.gui;

import com.eotw.weave.core.MagicCircle;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/**
 * Routing Minigame — Click nodes in the correct hidden order.
 * Shows numbers, highlights the current target, and provides visual feedback.
 */
public class RoutingMinigameScreen extends WeaveMinigameScreen {
    private final List<Node> nodes = new ArrayList<>();
    private final List<Integer> correctOrder = new ArrayList<>();
    private int nextExpected = 0;
    private int lastClickedIndex = -1;
    private long lastClickTime = 0;
    private boolean gridBuilt = false;

    private static final int NODE_SIZE = 44;
    private static final int NODE_GAP = 16;

    public RoutingMinigameScreen(MagicCircle circle, boolean mainHand) {
        super(Component.literal("Routing Weave — Circle " + circle.getLevel()), circle, mainHand);
        // difficulty is already set by the superclass via circle.getMinigameDifficulty()
        // No need to assign it here — it's final!
    }

    @Override
    protected void init() {
        super.init();
        buildGrid(difficulty);
        gridBuilt = true;
    }

    @Override
    protected void onFailureReset() {
        // Reset progress on this grid, shuffle a new one
        buildGrid(difficulty);
    }

    private void buildGrid(int count) {
        nodes.clear();
        correctOrder.clear();
        nextExpected = 0;
        lastClickedIndex = -1;

        Random random = new Random();

        int cols = (int) Math.ceil(Math.sqrt(count));
        int rows = (int) Math.ceil((double) count / cols);

        int totalWidth = cols * (NODE_SIZE + NODE_GAP) - NODE_GAP;
        int totalHeight = rows * (NODE_SIZE + NODE_GAP) - NODE_GAP;
        int startX = (width - totalWidth) / 2;
        int startY = (height - totalHeight) / 2 + 20;

        List<Integer> indices = new ArrayList<>();
        for (int i = 0; i < count; i++) indices.add(i);
        Collections.shuffle(indices, random);

        for (int i = 0; i < count; i++) {
            int col = i % cols;
            int row = i / cols;
            int x = startX + col * (NODE_SIZE + NODE_GAP);
            int y = startY + row * (NODE_SIZE + NODE_GAP);
            nodes.add(new Node(x, y, indices.get(i), i));
        }

        List<Integer> order = new ArrayList<>();
        for (int i = 0; i < count; i++) order.add(i);
        Collections.shuffle(order, random);
        correctOrder.addAll(order);
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        if (!gridBuilt) {
            buildGrid(difficulty);
            gridBuilt = true;
        }

        renderBackground(gui);
        int centerX = width / 2;

        gui.drawCenteredString(font, "§l§b✦ ROUTING WEAVE ✦", centerX, 20, 0x66CCFF);
        gui.drawCenteredString(font, "Click the nodes in the correct order", centerX, 42, 0xCCCCCC);

        int progress = (nextExpected * 100) / Math.max(1, correctOrder.size());
        String progressText = "Progress: " + nextExpected + "/" + correctOrder.size() + " (" + progress + "%)";
        gui.drawCenteredString(font, progressText, centerX, 60, 0xFFFFFF);

        int barX = centerX - 100;
        int barY = 74;
        int barW = 200;
        int barH = 6;
        gui.fill(barX, barY, barX + barW, barY + barH, 0x44FFFFFF);
        gui.fill(barX, barY, barX + (int)(barW * (float)nextExpected / correctOrder.size()), barY + barH, 0x88AAFFAA);

        if (nextExpected < correctOrder.size()) {
            int targetPosition = correctOrder.get(nextExpected);
            if (targetPosition < nodes.size()) {
                Node targetNode = nodes.get(targetPosition);
                String hint = "§e▶ Find Node " + (nextExpected + 1) + " (" + (char)('A' + targetNode.index % 26) + ")";
                gui.drawCenteredString(font, hint, centerX, 90, 0xFFFFAA);
            }
        } else {
            gui.drawCenteredString(font, "§a✦ All nodes found! ✦", centerX, 90, 0xAAFFAA);
        }

        for (Node node : nodes) {
            boolean isCurrentTarget = nextExpected < correctOrder.size() &&
                    node.index == correctOrder.get(nextExpected);
            boolean isVisited = node.visited;
            boolean isHovered = mouseX >= node.x && mouseX <= node.x + NODE_SIZE &&
                    mouseY >= node.y && mouseY <= node.y + NODE_SIZE;
            boolean isLastClicked = lastClickedIndex == node.index &&
                    System.currentTimeMillis() - lastClickTime < 300;

            int bgColor;
            if (isVisited) {
                bgColor = 0xFF44AA44;
            } else if (isCurrentTarget) {
                bgColor = 0xFFFFAA00;
            } else if (isLastClicked) {
                bgColor = 0xFFFF4444;
            } else if (isHovered) {
                bgColor = 0xFF4488BB;
            } else {
                bgColor = 0xFF334466;
            }

            gui.fill(node.x, node.y, node.x + NODE_SIZE, node.y + NODE_SIZE, bgColor);

            int borderColor = isVisited ? 0xFF66FF66 : (isCurrentTarget ? 0xFFFFAA44 : 0xFF8888AA);
            gui.fill(node.x, node.y, node.x + NODE_SIZE, node.y + 2, borderColor);
            gui.fill(node.x, node.y + NODE_SIZE - 2, node.x + NODE_SIZE, node.y + NODE_SIZE, borderColor);
            gui.fill(node.x, node.y, node.x + 2, node.y + NODE_SIZE, borderColor);
            gui.fill(node.x + NODE_SIZE - 2, node.y, node.x + NODE_SIZE, node.y + NODE_SIZE, borderColor);

            String label;
            int labelColor;

            if (isVisited) {
                int orderNum = -1;
                for (int i = 0; i < correctOrder.size(); i++) {
                    if (correctOrder.get(i) == node.index) {
                        orderNum = i + 1;
                        break;
                    }
                }
                label = "✓" + orderNum;
                labelColor = 0xFFFFFF;
            } else if (isCurrentTarget) {
                label = "★" + (nextExpected + 1);
                labelColor = 0xFFFFDD;
            } else {
                char letter = (char)('A' + node.index % 26);
                label = String.valueOf(letter);
                labelColor = 0x8899BB;
            }

            gui.drawCenteredString(font, label, node.x + NODE_SIZE/2, node.y + NODE_SIZE/2 - 4, labelColor);

            if (isCurrentTarget && !isVisited) {
                float pulse = 0.6f + 0.4f * (float) Math.sin(System.currentTimeMillis() / 200.0);
                gui.fill(node.x - 4, node.y - 4, node.x + NODE_SIZE + 4, node.y + NODE_SIZE + 4,
                        (int)(0x33 * pulse) << 24 | 0x00FFAA44);
            }
        }

        gui.drawCenteredString(font, "Click nodes in the correct order (1 → 2 → 3 ...)", centerX, height - 30, 0x888888);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);

        if (nextExpected >= correctOrder.size()) return true;

        for (Node node : nodes) {
            if (mouseX >= node.x && mouseX <= node.x + NODE_SIZE &&
                mouseY >= node.y && mouseY <= node.y + NODE_SIZE) {

                if (node.visited) return true;

                int expectedNodeIndex = correctOrder.get(nextExpected);

                if (node.index == expectedNodeIndex) {
                    node.visited = true;
                    nextExpected++;

                    if (nextExpected >= correctOrder.size()) {
                        winMinigame();
                    }
                } else {
                    lastClickedIndex = node.index;
                    lastClickTime = System.currentTimeMillis();
                    failMinigame();
                }
                return true;
            }
        }

        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public void tick() {
        super.tick();
        if (lastClickedIndex != -1 && System.currentTimeMillis() - lastClickTime > 300) {
            lastClickedIndex = -1;
        }
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    private static class Node {
        final int x, y;
        final int index;
        final int displayIndex;
        boolean visited = false;

        Node(int x, int y, int index, int displayIndex) {
            this.x = x;
            this.y = y;
            this.index = index;
            this.displayIndex = displayIndex;
        }
    }
}