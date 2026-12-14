package com.eotw.weave.client.hud;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.core.AuraMode;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.LocalPlayer;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, value = Dist.CLIENT)
public class ModeHUD {
    @SubscribeEvent
    public static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer player = mc.player;
        if (player == null) return;

        player.getCapability(PlayerAuraProvider.PLAYER_AURA).ifPresent(auraData -> {
            if (!auraData.isAwakened()) return;
            AuraMode mode = auraData.getMode();
            if (mode == AuraMode.NONE) return;

            GuiGraphics gui = event.getGuiGraphics();
            int screenWidth = mc.getWindow().getGuiScaledWidth();
            int screenHeight = mc.getWindow().getGuiScaledHeight();

            String modeText = mode == AuraMode.OFFENSE ? "⚔ OFFENSE" : "🛡 DEFENSE";
            int color = mode == AuraMode.OFFENSE ? 0xFFFF4444 : 0x4444FFFF;
            int x = screenWidth / 2 + 100;
            int y = screenHeight - 55;
            gui.drawString(mc.font, modeText, x, y, color);
        });
    }
}