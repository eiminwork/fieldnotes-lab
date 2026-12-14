package com.eotw.weave.client.gui;

import com.eotw.weave.core.MagicCircle;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class PatternMinigameScreen extends WeaveMinigameScreen {
    private static final int[] KEYS = {GLFW.GLFW_KEY_W, GLFW.GLFW_KEY_A, GLFW.GLFW_KEY_S, GLFW.GLFW_KEY_D};
    private static final String[] LABELS = {"W", "A", "S", "D"};

    private final List<Integer> sequence = new ArrayList<>();
    private int inputIndex = 0;
    private int round = 0;
    private final int requiredRounds;
    private boolean showingSequence = true;
    private long showSequenceUntil = 0;

    public PatternMinigameScreen(MagicCircle circle, boolean mainHand) {
        super(Component.literal("Pattern Weave — Circle " + circle.getLevel()), circle, mainHand);
        this.requiredRounds = Math.max(1, difficulty - 2);
        generateSequence();
        showSequenceUntil = System.currentTimeMillis() + 2000;
    }

    private void generateSequence() {
        sequence.clear();
        inputIndex = 0;
        Random random = new Random();
        int length = Math.min(4 + round, difficulty);
        for (int i = 0; i < length; i++) {
            sequence.add(random.nextInt(4));
        }
        showingSequence = true;
        showSequenceUntil = System.currentTimeMillis() + 2000;
    }

    @Override
    protected void onFailureReset() {
        // Reset current round's input, keep the same sequence
        inputIndex = 0;
        showingSequence = true;
        showSequenceUntil = System.currentTimeMillis() + 1500;
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int centerX = width / 2;
        int centerY = height / 2;

        drawLives(gui);
        gui.drawCenteredString(font, "§lPATTERN WEAVE", centerX, centerY - 140, 0xFFAAFF);

        if (isInFailureCooldown()) {
            gui.drawCenteredString(font, "§c✗ Wrong! Try again. Lives: " + lives, centerX, centerY - 120, 0xFF4444);
        } else {
            gui.drawCenteredString(font, "Memorize the sequence, repeat it with WASD", centerX, centerY - 120, 0xCCCCCC);
        }
        gui.drawCenteredString(font, "Round " + (round + 1) + "/" + requiredRounds, centerX, centerY - 100, 0xCCCCFF);

        int boxSize = 40;
        int gap = 12;
        int totalWidth = sequence.size() * (boxSize + gap) - gap;
        int startX = centerX - totalWidth / 2;
        int startY = centerY - 40;

        for (int i = 0; i < sequence.size(); i++) {
            int keyIndex = sequence.get(i);
            int x = startX + i * (boxSize + gap);
            int y = startY;

            boolean isCurrent = (i == inputIndex && !showingSequence);
            boolean isPast = (i < inputIndex);

            int bgColor;
            if (isPast) bgColor = 0xFF44AA44;
            else if (isCurrent) bgColor = 0xFFFFAA00;
            else bgColor = 0xFF333333;
            if (showingSequence) bgColor = 0xFF2266AA;

            gui.fill(x, y, x + boxSize, y + boxSize, bgColor);
            gui.drawCenteredString(font, LABELS[keyIndex], x + boxSize/2, y + boxSize/2 - 4, 0xFFFFFF);
            gui.drawCenteredString(font, String.valueOf(i + 1), x + boxSize/2, y - 12, 0x999999);
        }

        if (showingSequence) {
            gui.drawCenteredString(font, "§eWatch the sequence... press any key to skip", centerX, centerY + 60, 0xFFFFAA);
        } else {
            gui.drawCenteredString(font, "§aYour turn! Press the correct key.", centerX, centerY + 60, 0xAAFFAA);
        }

        gui.drawCenteredString(font, "Progress: " + inputIndex + "/" + sequence.size(), centerX, centerY + 90, 0xCCCCCC);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (showingSequence) {
            showingSequence = false;
            return true;
        }

        for (int i = 0; i < KEYS.length; i++) {
            if (keyCode == KEYS[i]) {
                if (isInFailureCooldown()) return true;
                if (sequence.get(inputIndex) == i) {
                    inputIndex++;
                    if (inputIndex >= sequence.size()) {
                        round++;
                        if (round >= requiredRounds) {
                            winMinigame();
                        } else {
                            generateSequence();
                        }
                    }
                } else {
                    failMinigame();
                }
                return true;
            }
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public void tick() {
        super.tick();
        if (showingSequence && System.currentTimeMillis() > showSequenceUntil) {
            showingSequence = false;
        }
    }
}