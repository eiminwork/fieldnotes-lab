package com.eotw.weave.client.hud;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.ManaProvider;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.LocalPlayer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Mana HUD — displays current mana pool as a bar at the bottom center of the screen.
 * Shows: ♏ MANA ████████░░░ 64/100 [+5/s]
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, value = Dist.CLIENT)
public class ManaHUD {
    private static final int BAR_WIDTH = 120;
    private static final int BAR_HEIGHT = 8;

    @SubscribeEvent
    public static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer player = mc.player;
        if (player == null) return;

        player.getCapability(ManaProvider.MANA).ifPresent(mana -> {
            GuiGraphics gui = event.getGuiGraphics();
            int screenWidth = mc.getWindow().getGuiScaledWidth();
            int screenHeight = mc.getWindow().getGuiScaledHeight();

            int centerX = screenWidth / 2;
            int barX = centerX - BAR_WIDTH / 2;
            int barY = screenHeight - 40;

            float current = mana.getCurrentMana();
            float max = mana.getMaxMana();
            float regen = mana.getRegenPerSecond();
            float pct = max > 0 ? current / max : 0;

            // Background
            gui.fill(barX - 1, barY - 1, barX + BAR_WIDTH + 1, barY + BAR_HEIGHT + 1, 0xFF333333);

            // Mana bar — color shifts from blue (full) to red (empty)
            int barColor;
            if (pct > 0.5f) {
                int r = (int)(255 * (1 - pct) * 2);
                barColor = 0xFF000000 | (r << 16) | 0x4400FF;
            } else {
                int g = (int)(255 * pct * 2);
                barColor = 0xFF000000 | 0xAA0000 | (g << 8);
            }
            gui.fill(barX, barY, barX + (int)(BAR_WIDTH * pct), barY + BAR_HEIGHT, barColor);

            // Border
            gui.fill(barX, barY, barX + BAR_WIDTH, barY + 1, 0xFF8888FF);
            gui.fill(barX, barY + BAR_HEIGHT - 1, barX + BAR_WIDTH, barY + BAR_HEIGHT, 0xFF8888FF);
            gui.fill(barX, barY, barX + 1, barY + BAR_HEIGHT, 0xFF8888FF);
            gui.fill(barX + BAR_WIDTH - 1, barY, barX + BAR_WIDTH, barY + BAR_HEIGHT, 0xFF8888FF);

            // Text
            String text = String.format("♏ MANA  %.0f/%.0f  [+%.0f/s]", current, max, regen);
            gui.drawCenteredString(mc.font, text, centerX, barY - 12, 0x88CCFF);

            // Low mana warning (pulsing red text)
            if (pct < 0.2f) {
                float pulse = (float) Math.sin(System.currentTimeMillis() / 300.0) * 0.3f + 0.7f;
                int pulseColor = (int)(pulse * 255) << 16 | 0x3300;
                gui.drawCenteredString(mc.font, "⚠ LOW MANA", centerX, barY - 24, pulseColor | 0xFF000000);
            }
        });
    }
}