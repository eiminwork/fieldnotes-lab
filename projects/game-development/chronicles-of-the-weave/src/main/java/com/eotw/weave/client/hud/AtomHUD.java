package com.eotw.weave.client.hud;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.core.Atom;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, value = Dist.CLIENT)
public class AtomHUD {
    private static final ResourceLocation ORB_TEXTURE = new ResourceLocation(WeaveMod.MOD_ID, "textures/gui/atom_orb.png");
    private static final ResourceLocation GLOW_TEXTURE = new ResourceLocation(WeaveMod.MOD_ID, "textures/gui/atom_glow.png");

    private static final int ORB_SIZE = 12;
    private static final int GLOW_SIZE = 20;
    private static final int SPACING = 4;
    private static final int MAX_ORBS = 5;

    @SubscribeEvent
    public static void onRenderGui(RenderGuiEvent.Post event) {
        Minecraft mc = Minecraft.getInstance();
        LocalPlayer player = mc.player;
        if (player == null) return;

        player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(atomData -> {
            List<Map.Entry<Atom, Float>> sortedAtoms = atomData.getAtomFluencies().entrySet().stream()
                    .filter(e -> e.getValue() > 0.05f)
                    .sorted(Map.Entry.<Atom, Float>comparingByValue(Comparator.reverseOrder()))
                    .limit(MAX_ORBS)
                    .collect(Collectors.toList());

            if (sortedAtoms.isEmpty()) return;

            GuiGraphics gui = event.getGuiGraphics();
            int screenWidth = mc.getWindow().getGuiScaledWidth();
            int screenHeight = mc.getWindow().getGuiScaledHeight();

            int startX = screenWidth / 2 + 95;
            int startY = screenHeight - 60;

            int totalWidth = sortedAtoms.size() * (ORB_SIZE + SPACING) - SPACING + 8;
            int totalHeight = ORB_SIZE + 8;
            gui.fill(startX - 4, startY - 4, startX + totalWidth + 4, startY + totalHeight + 4, 0x66000000);

            for (int i = 0; i < sortedAtoms.size(); i++) {
                Map.Entry<Atom, Float> entry = sortedAtoms.get(i);
                Atom atom = entry.getKey();
                float fluency = entry.getValue();

                int x = startX + i * (ORB_SIZE + SPACING);
                int y = startY;

                if (fluency >= 0.6f) {
                    RenderSystem.setShaderColor(1.0f, 1.0f, 1.0f, 0.5f + (fluency - 0.6f) * 0.5f);
                    gui.blit(GLOW_TEXTURE, x - (GLOW_SIZE - ORB_SIZE) / 2, y - (GLOW_SIZE - ORB_SIZE) / 2,
                            0, 0, GLOW_SIZE, GLOW_SIZE, GLOW_SIZE, GLOW_SIZE);
                }

                int color = atom.getColorHex();   // <-- FIXED: use getColorHex()
                float r = ((color >> 16) & 0xFF) / 255.0f;
                float g = ((color >> 8) & 0xFF) / 255.0f;
                float b = (color & 0xFF) / 255.0f;
                float brightness = 0.4f + 0.6f * fluency;
                RenderSystem.setShaderColor(r * brightness, g * brightness, b * brightness, 0.9f);

                gui.blit(ORB_TEXTURE, x, y, 0, 0, ORB_SIZE, ORB_SIZE, ORB_SIZE, ORB_SIZE);

                RenderSystem.setShaderColor(1.0f, 1.0f, 1.0f, 1.0f);

                int barWidth = ORB_SIZE;
                int barHeight = 2;
                int barX = x;
                int barY = y + ORB_SIZE + 1;
                gui.fill(barX, barY, barX + barWidth, barY + barHeight, 0x88000000);
                gui.fill(barX, barY, barX + (int)(barWidth * fluency), barY + barHeight, 0xFFFFFFFF);
            }
        });
    }
}