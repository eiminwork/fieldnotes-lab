package com.eotw.weave.client.gui;

import com.eotw.weave.core.MagicCircle;
import com.eotw.weave.core.MinigameType;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.network.packet.SpellCastC2SPacket;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

public abstract class WeaveMinigameScreen extends Screen {
    protected final MagicCircle circle;
    protected final boolean mainHand;
    protected final int difficulty;
    protected int lives = 3;
    private long failureTime = 0;
    private static final long FAILURE_COOLDOWN_MS = 800;

    protected WeaveMinigameScreen(Component title, MagicCircle circle, boolean mainHand) {
        super(title);
        this.circle = circle;
        this.mainHand = mainHand;
        this.difficulty = circle.getMinigameDifficulty();
    }

    protected void winMinigame() {
        NetworkHandler.sendToServer(new SpellCastC2SPacket(mainHand, true));
        onClose();
    }

    protected void failMinigame() {
        lives--;
        if (lives <= 0) {
            NetworkHandler.sendToServer(new SpellCastC2SPacket(mainHand, false));
            onClose();
        } else {
            // Give visual feedback and reset the current challenge, not the whole minigame
            failureTime = System.currentTimeMillis();
            onFailureReset();
        }
    }

    /**
     * Called after a non-lethal failure. Subclasses reset current round/challenge here.
     */
    protected void onFailureReset() {
        // Default: do nothing, subclasses override
    }

    protected boolean isInFailureCooldown() {
        return System.currentTimeMillis() - failureTime < FAILURE_COOLDOWN_MS;
    }

    /**
     * Draws the shared lives display at the top of the screen.
     */
    protected void drawLives(GuiGraphics gui) {
        StringBuilder hearts = new StringBuilder();
        for (int i = 0; i < lives; i++) hearts.append("❤ ");
        for (int i = lives; i < 3; i++) hearts.append("♡ ");
        gui.drawCenteredString(font, hearts.toString().trim(), width / 2, 8, 0xFF6666);
    }

    @Override
    public boolean isPauseScreen() {
        return false;
    }

    public static void openForCircle(MagicCircle circle, boolean mainHand) {
        Minecraft mc = Minecraft.getInstance();
        Screen screen = switch (circle.getMinigameType()) {
            case RHYTHM -> new RhythmMinigameScreen(circle, mainHand);
            case PATTERN -> new PatternMinigameScreen(circle, mainHand);
            case ROUTING -> new RoutingMinigameScreen(circle, mainHand);
        };
        mc.setScreen(screen);
    }

    public static void openOrCastDirect(MagicCircle circle, boolean mainHand) {
        if (circle.getLevel() <= 1) {
            NetworkHandler.sendToServer(new SpellCastC2SPacket(mainHand, true));
        } else {
            openForCircle(circle, mainHand);
        }
    }
}