package com.eotw.weave.client.hud;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.AuraRank;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.LocalPlayer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

// Legacy Aura HUD — replaced by AuraHudOverlay (registered via IGuiOverlay in ClientSetup)
// Kept for reference but no longer auto-subscribed to avoid double rendering.
public class AuraHUD {
    private static final int BAR_WIDTH = 100;
    private static final int BAR_HEIGHT = 6;

    @SubscribeEvent
    public static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer player = mc.player;
        if (player == null) return;

        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(auraData -> {
            if (!auraData.isAwakened()) {
                if (auraData.getStrain() > 1500) {
                    drawAwakeningHint(event.getGuiGraphics(), mc);
                }
                return;
            }

            GuiGraphics gui = event.getGuiGraphics();
            int screenWidth = mc.getWindow().getGuiScaledWidth();
            int screenHeight = mc.getWindow().getGuiScaledHeight();

            int barX = screenWidth / 2 - (BAR_WIDTH / 2);
            int barY = screenHeight - 45;

            AuraRank rank = auraData.getRank();
            int current = auraData.getCurrentPool();
            int max = rank.getPoolSize();
            float ratio = Math.min(1.0f, (float) current / max);

            gui.fill(barX, barY, barX + BAR_WIDTH, barY + BAR_HEIGHT, 0x88000000);
            int color = getRankColor(rank);
            gui.fill(barX, barY, barX + (int)(BAR_WIDTH * ratio), barY + BAR_HEIGHT, color);
            gui.fill(barX, barY, barX + BAR_WIDTH, barY + 1, 0x99FFFFFF);
            gui.fill(barX, barY + BAR_HEIGHT - 1, barX + BAR_WIDTH, barY + BAR_HEIGHT, 0x99FFFFFF);

            String rankName = rank.getDisplayName();
            int rankX = barX + BAR_WIDTH + 6;
            int rankY = barY - 2;
            gui.drawString(mc.font, rankName, rankX, rankY, 0xFFFFFF);

            int strain = auraData.getStrain();
            int nextRankStrain = getNextRankStrain(rank);
            if (nextRankStrain > 0) {
                float strainRatio = Math.min(1.0f, (float) strain / nextRankStrain);
                int dotX = barX;
                int dotY = barY + BAR_HEIGHT + 2;
                gui.fill(dotX, dotY, dotX + BAR_WIDTH, dotY + 2, 0x44FFFFFF);
                gui.fill(dotX, dotY, dotX + (int)(BAR_WIDTH * strainRatio), dotY + 2, 0x99FFFFFF);
            }
        });
    }

    private static int getRankColor(AuraRank rank) {
        return switch (rank) {
            case MORTAL -> 0xFF888888;
            case IRON -> 0xFFCCCCCC;
            case BRONZE -> 0xFFCD7F32;
            case SILVER -> 0xFFC0C0C0;
            case GOLD -> 0xFFFFD700;
            case DIAMOND -> 0xFF00FFFF;
            case SAINT -> 0xFFFF00FF;
        };
    }

    private static int getNextRankStrain(AuraRank currentRank) {
        AuraRank[] ranks = AuraRank.values();
        int idx = currentRank.ordinal();
        if (idx + 1 < ranks.length) {
            return ranks[idx + 1].getStrainNeeded();
        }
        return 0;
    }

    private static void drawAwakeningHint(GuiGraphics gui, Minecraft mc) {
        int screenWidth = mc.getWindow().getGuiScaledWidth();
        int screenHeight = mc.getWindow().getGuiScaledHeight();
        String text = "Aura strain building...";
        int x = screenWidth / 2 - mc.font.width(text) / 2;
        int y = screenHeight - 60;
        gui.drawString(mc.font, text, x, y, 0x88FFFFFF);
    }
}