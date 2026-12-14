package com.eotw.weave.client.gui;

import com.eotw.weave.core.MagicCircle;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.network.chat.Component;
import org.lwjgl.glfw.GLFW;

public class RhythmMinigameScreen extends WeaveMinigameScreen {
    private int requiredBeats;
    private int successfulBeats = 0;
    private long startTime;
    private float currentRadius;
    private final float targetRadius = 50.0f;
    private final float startRadius = 150.0f;
    private final long beatDurationMs = 1500;
    private boolean failedThisBeat = false;

    public RhythmMinigameScreen(MagicCircle circle, boolean mainHand) {
        super(Component.literal("Rhythm Weave — Circle " + circle.getLevel()), circle, mainHand);
        this.requiredBeats = difficulty;
        this.startTime = System.currentTimeMillis();
    }

    @Override
    public void render(GuiGraphics gui, int mouseX, int mouseY, float partialTick) {
        renderBackground(gui);
        int centerX = this.width / 2;
        int centerY = this.height / 2;

        drawLives(gui);

        long elapsed = System.currentTimeMillis() - startTime;
        boolean failed = elapsed > beatDurationMs && !failedThisBeat;

        if (failed) {
            // Missed the beat - lose a life but don't close
            failedThisBeat = true;
            startTime = System.currentTimeMillis();
            failMinigame();
        }

        float progress = (float) (elapsed % beatDurationMs) / beatDurationMs;
        currentRadius = startRadius - (progress * (startRadius - targetRadius));

        gui.drawCenteredString(this.font, "Press SPACE when the inner ring aligns!", centerX, centerY - 180, 0xAAFFFF);
        gui.drawCenteredString(this.font, "Missed beats cost a life (❤ = " + lives + ")", centerX, centerY - 162, 0x888888);

        // Target ring (green)
        drawHollowSquare(gui, centerX, centerY, targetRadius, 0xFF00FF00);
        // Moving ring (red)
        int movingColor = isInFailureCooldown() ? 0x88FF4444 : 0xFFFF4444;
        drawHollowSquare(gui, centerX, centerY, currentRadius, movingColor);

        // Show perfect zone
        drawHollowSquare(gui, centerX, centerY, targetRadius + 12, 0x3300FF00);
        drawHollowSquare(gui, centerX, centerY, targetRadius - 12, 0x3300FF00);

        String status;
        if (isInFailureCooldown()) {
            status = "§c✗ Missed!";
        } else if (successfulBeats > 0) {
            status = "§a✓ " + successfulBeats + "/" + requiredBeats;
        } else {
            status = "Waiting...";
        }
        gui.drawCenteredString(this.font, status, centerX, centerY + 170, 0xFFFFFF);

        // Progress bar
        int barX = centerX - 100;
        int barY = centerY + 185;
        float pct = (float) successfulBeats / requiredBeats;
        gui.fill(barX, barY, barX + 200, barY + 6, 0x44FFFFFF);
        gui.fill(barX, barY, barX + (int)(200 * pct), barY + 6, 0x88AAFFAA);

        super.render(gui, mouseX, mouseY, partialTick);
    }

    private void drawHollowSquare(GuiGraphics graphics, int cx, int cy, float r, int color) {
        int ri = (int) r;
        graphics.fill(cx - ri, cy - ri, cx + ri, cy - ri + 2, color);
        graphics.fill(cx - ri, cy + ri - 2, cx + ri, cy + ri, color);
        graphics.fill(cx - ri, cy - ri, cx - ri + 2, cy + ri, color);
        graphics.fill(cx + ri - 2, cy - ri, cx + ri, cy + ri, color);
    }

    @Override
    public void onFailureReset() {
        // Continue to next beat
        startTime = System.currentTimeMillis();
        failedThisBeat = false;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_SPACE && !isInFailureCooldown()) {
            failedThisBeat = false;
            float distance = Math.abs(currentRadius - targetRadius);
            if (distance < 12.0f) {
                successfulBeats++;
                if (successfulBeats >= requiredBeats) {
                    winMinigame();
                } else {
                    startTime = System.currentTimeMillis();
                }
            } else {
                failMinigame();
            }
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }
}