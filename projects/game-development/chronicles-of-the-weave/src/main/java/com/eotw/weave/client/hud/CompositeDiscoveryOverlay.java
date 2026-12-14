package com.eotw.weave.client.hud;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraftforge.client.gui.overlay.ForgeGui;
import net.minecraftforge.client.gui.overlay.IGuiOverlay;

/**
 * Dramatic full-screen flash overlay triggered on composite discovery.
 * Phase 1: bright flash (10 ticks), Phase 2: fade to black (20 ticks),
 * Phase 3: composite name/description burn-in (30 ticks), Phase 4: fade out.
 */
public class CompositeDiscoveryOverlay implements IGuiOverlay {
    private static boolean active = false;
    private static int phase = 0;       // 0=idle, 1=flash, 2=blacken, 3=burnin, 4=fadeout
    private static float phaseTick = 0f;
    private static int flashColor = 0xFFFFFF;
    private static String compositeName = "";
    private static String compositeEffect = "";

    public static void trigger(int atomColor, String name, String effect) {
        active = true;
        phase = 1;
        phaseTick = 0f;
        flashColor = atomColor;
        compositeName = name;
        compositeEffect = effect;
    }

    @Override
    public void render(ForgeGui gui, GuiGraphics g, float partialTick, int sw, int sh) {
        if (!active) return;

        phaseTick += partialTick;

        switch (phase) {
            case 1 -> { // Bright flash — 8 ticks
                float t = Math.min(phaseTick / 8f, 1f);
                float a = t < 0.5f ? t * 2f : (1f - t) * 2f;
                drawFullScreen(g, sw, sh, flashColor, (int)(a * 200));
                if (phaseTick >= 8f) { phase = 2; phaseTick = 0f; }
            }
            case 2 -> { // Fade to dark — 15 ticks
                float a = Math.min(phaseTick / 15f, 1f);
                drawFullScreen(g, sw, sh, 0x000000, (int)(a * 180));
                if (phaseTick >= 15f) { phase = 3; phaseTick = 0f; }
            }
            case 3 -> { // Burn-in text — 40 ticks
                drawFullScreen(g, sw, sh, 0x000000, 180);

                Minecraft mc = Minecraft.getInstance();
                float textAlpha = Math.min(phaseTick / 12f, 1f);
                int ta = (int)(textAlpha * 255);

                int accentColor = (ta << 24) | (flashColor & 0x00FFFFFF);
                int whiteAlpha  = (ta << 24) | 0x00FFFFFF;
                int grayAlpha   = (ta << 24) | 0x00888888;

                // "NEW COMPOSITE"
                g.drawCenteredString(mc.font, "✦  NEW COMPOSITE DISCOVERED  ✦",
                        sw / 2, sh / 2 - 30, accentColor);
                // Name
                g.drawCenteredString(mc.font, compositeName,
                        sw / 2, sh / 2 - 14, whiteAlpha);
                // Separator
                g.fill(sw / 2 - 60, sh / 2 - 4, sw / 2 + 60, sh / 2 - 3, accentColor);
                // Effect
                g.drawCenteredString(mc.font, compositeEffect,
                        sw / 2, sh / 2 + 4, grayAlpha);

                if (phaseTick >= 40f) { phase = 4; phaseTick = 0f; }
            }
            case 4 -> { // Fade out — 20 ticks
                float a = 1f - Math.min(phaseTick / 20f, 1f);
                drawFullScreen(g, sw, sh, 0x000000, (int)(a * 180));

                if (phaseTick >= 20f) { active = false; phase = 0; phaseTick = 0f; }
            }
        }
    }

    private void drawFullScreen(GuiGraphics g, int sw, int sh, int rgb, int alpha) {
        int color = (alpha << 24) | (rgb & 0x00FFFFFF);
        g.fill(0, 0, sw, sh, color);
    }
}
