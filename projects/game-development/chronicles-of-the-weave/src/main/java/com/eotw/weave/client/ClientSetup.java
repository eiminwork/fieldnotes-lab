package com.eotw.weave.client;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.client.hud.AtomGainHudEffect;
import com.eotw.weave.client.hud.AuraHudOverlay;
import com.eotw.weave.client.hud.CompositeDiscoveryOverlay;
import com.eotw.weave.client.renderer.NPCCompanionRenderer;
import com.eotw.weave.client.renderer.ProjectileSpellRenderer;
import com.eotw.weave.registry.EntityRegistry;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.RegisterGuiOverlaysEvent;
import net.minecraftforge.client.gui.overlay.VanillaGuiOverlay;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public class ClientSetup {

    @SubscribeEvent
    public static void registerRenderers(EntityRenderersEvent.RegisterRenderers event) {
        event.registerEntityRenderer(EntityRegistry.SPELL_PROJECTILE.get(), ProjectileSpellRenderer::new);
        event.registerEntityRenderer(EntityRegistry.NPC_COMPANION.get(), NPCCompanionRenderer::new);
    }

    @SubscribeEvent
    public static void registerOverlays(RegisterGuiOverlaysEvent event) {
        // Render above the XP bar
        event.registerAbove(VanillaGuiOverlay.EXPERIENCE_BAR.id(), "aura_hud", new AuraHudOverlay());
        // Screen-edge pulses (render at top layer)
        event.registerAboveAll("atom_gain_effect", new AtomGainHudEffect());
        // Full-screen composite discovery cinematic
        event.registerAboveAll("composite_discovery", new CompositeDiscoveryOverlay());
    }
}
