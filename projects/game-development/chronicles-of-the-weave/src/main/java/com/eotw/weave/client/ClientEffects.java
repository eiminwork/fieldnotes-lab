package com.eotw.weave.client;

import com.eotw.weave.client.hud.CompositeDiscoveryOverlay;
import com.eotw.weave.core.Composite;
import net.minecraft.client.Minecraft;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;

public final class ClientEffects {
    private ClientEffects() {}

    public static void onCompositeDiscovered(String compositeName, String message) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;

        // Trigger full-screen cinematic overlay
        try {
            Composite composite = Composite.valueOf(compositeName);
            // Calculate a representative color from the first required atom
            int atomColor = composite.getRequiredAtoms().get(0).getColorHex();
            CompositeDiscoveryOverlay.trigger(atomColor, composite.getDisplayName(), composite.getBonusEffect());

            // Also trigger particle burst + messages
            mc.player.displayClientMessage(Component.literal(message), false);
            mc.player.displayClientMessage(Component.literal("§b✦ " + compositeName + " ✦"), true);

            for (int i = 0; i < 40; i++) {
                double ox = (mc.player.getRandom().nextDouble() - 0.5) * 2;
                double oy = mc.player.getRandom().nextDouble() * 2;
                double oz = (mc.player.getRandom().nextDouble() - 0.5) * 2;
                mc.level.addParticle(ParticleTypes.ENCHANT, mc.player.getX() + ox, mc.player.getY() + oy, mc.player.getZ() + oz, 0, 0.05, 0);
            }

            mc.player.displayClientMessage(Component.literal(composite.getBonusEffect()), true);
        } catch (IllegalArgumentException ignored) {
        }
    }
}
