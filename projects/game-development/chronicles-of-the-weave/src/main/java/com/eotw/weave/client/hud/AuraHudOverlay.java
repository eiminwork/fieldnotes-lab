package com.eotw.weave.client.hud;

import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.AuraRank;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.world.entity.player.Player;
import net.minecraftforge.client.gui.overlay.IGuiOverlay;

/**
 * Always-on aura HUD: a thin arc above the hotbar XP bar.
 * Arc fill = strain / max pool. Colour = AuraRank gradient.
 */
public class AuraHudOverlay implements IGuiOverlay {

    private static final int[] RANK_COLORS = {
            0xFF888888, // MORTAL
            0xFF5599FF, // INITIATE
            0xFF44DDAA, // ADEPT
            0xFFFFAA00, // MAGE
            0xFFFF4444, // ARCHMAGE
            0xFFFFFFFF, // SAINT
    };

    @Override
    public void render(net.minecraftforge.client.gui.overlay.ForgeGui gui, GuiGraphics g,
                       float partialTick, int screenWidth, int screenHeight) {
        Minecraft mc = Minecraft.getInstance();
        Player player = mc.player;
        if (player == null || mc.options.hideGui) return;

        final int[] rankIndex = {0};
        final float[] strainFrac = {0f};

        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(aura -> {
            AuraRank rank = aura.getRank();
            rankIndex[0] = rank.ordinal();
            // FIX: Use getRank().getPoolSize() instead of getPool()
            float pool = rank.getPoolSize();
            strainFrac[0] = pool > 0 ? (float) aura.getStrain() / pool : 0f;
        });

        if (rankIndex[0] == 0 && strainFrac[0] == 0f) return;

        int color = RANK_COLORS[Math.min(rankIndex[0], RANK_COLORS.length - 1)];
        float r = ((color >> 16) & 0xFF) / 255f;
        float gr = ((color >> 8) & 0xFF) / 255f;
        float b = (color & 0xFF) / 255f;

        int barWidth = 182;
        int barX = (screenWidth - barWidth) / 2;
        int barY = screenHeight - 32 - 4;

        int fillWidth = (int)(barWidth * strainFrac[0]);

        RenderSystem.setShaderColor(r * 0.25f, gr * 0.25f, b * 0.25f, 0.8f);
        g.fill(barX, barY, barX + barWidth, barY + 3, color & 0x40FFFFFF);

        RenderSystem.setShaderColor(1f, 1f, 1f, 1f);
        g.fill(barX, barY, barX + fillWidth, barY + 3, color | 0xCC000000);

        if (rankIndex[0] > 0) {
            AuraRank[] ranks = AuraRank.values();
            String label = ranks[rankIndex[0]].name();
            g.drawString(mc.font, label, barX + barWidth + 4, barY - 2, color | 0xFF000000, false);
        }
    }
}