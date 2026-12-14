package com.eotw.weave.client.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraftforge.client.gui.overlay.ForgeGui;
import net.minecraftforge.client.gui.overlay.IGuiOverlay;

/**
 * Screen-edge vignette that pulses in an atom's colour when fluency increases.
 * Triggered externally via AtomGainHudEffect.trigger(color).
 * Fades over ~2 seconds automatically.
 */
public class AtomGainHudEffect implements IGuiOverlay {
    private static int triggerColor = 0;
    private static float alpha = 0f;          // 0.0 → 1.0
    private static boolean fading = false;

    /** Call from AtomDataSyncS2CPacket when a fluency increase is detected. */
    public static void trigger(int hexColor) {
        triggerColor = hexColor;
        alpha = 0.55f;
        fading = true;
    }

    @Override
    public void render(ForgeGui gui, GuiGraphics g, float partialTick, int sw, int sh) {
        if (!fading || alpha <= 0f) return;

        float r = ((triggerColor >> 16) & 0xFF) / 255f;
        float gr = ((triggerColor >> 8) & 0xFF) / 255f;
        float b = (triggerColor & 0xFF) / 255f;

        int a = (int)(alpha * 255);
        int color = (a << 24) | (triggerColor & 0x00FFFFFF);

        int thickness = 32;
        // Top
        g.fill(0, 0, sw, thickness, color);
        // Bottom
        g.fill(0, sh - thickness, sw, sh, color);
        // Left
        g.fill(0, thickness, thickness, sh - thickness, color);
        // Right
        g.fill(sw - thickness, thickness, sw, sh - thickness, color);

        // Decay
        alpha -= 0.008f * partialTick;
        if (alpha <= 0f) { alpha = 0f; fading = false; }
    }
}
