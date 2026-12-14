package com.eotw.weave.client;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.GrimoireData;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.capability.PlayerAuraProvider;
import com.eotw.weave.client.gui.GrimoireScreen;
import com.eotw.weave.client.gui.WeaveMinigameScreen;
import com.eotw.weave.core.AuraRank;
import com.eotw.weave.core.MagicCircle;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.item.MediumItem;
import com.mojang.blaze3d.platform.InputConstants;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.InputEvent;
import net.minecraftforge.client.event.RegisterKeyMappingsEvent;
import net.minecraftforge.client.settings.KeyConflictContext;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.lwjgl.glfw.GLFW;

public class KeybindRegistry {
    public static final String CATEGORY = "key.category." + WeaveMod.MOD_ID;
    public static final String KEY_CAST_SPELL = "key." + WeaveMod.MOD_ID + ".cast_spell";
    public static final String KEY_OPEN_GRIMOIRE = "key." + WeaveMod.MOD_ID + ".open_grimoire";
    public static final String KEY_OPEN_STATS = "key." + WeaveMod.MOD_ID + ".open_stats";
    public static final String KEY_OPEN_COMPANIONS = "key." + WeaveMod.MOD_ID + ".open_companions";
    public static final String KEY_OPEN_PETS = "key." + WeaveMod.MOD_ID + ".open_pets";
    public static final String KEY_OPEN_FACTIONS = "key." + WeaveMod.MOD_ID + ".open_factions";
    public static final String KEY_OPEN_LIBRARY = "key." + WeaveMod.MOD_ID + ".open_library";
    public static final String KEY_OPEN_HALL = "key." + WeaveMod.MOD_ID + ".open_hall";
    public static final String KEY_OPEN_INSIGHTS = "key." + WeaveMod.MOD_ID + ".open_insights";
    public static final String KEY_OPEN_MARTIAL = "key." + WeaveMod.MOD_ID + ".open_martial";

    public static final KeyMapping CAST_SPELL_KEY = new KeyMapping(
            KEY_CAST_SPELL, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_R, CATEGORY);
    public static final KeyMapping OPEN_GRIMOIRE_KEY = new KeyMapping(
            KEY_OPEN_GRIMOIRE, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_G, CATEGORY);
    public static final KeyMapping OPEN_STATS_KEY = new KeyMapping(
            KEY_OPEN_STATS, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_P, CATEGORY);
    public static final KeyMapping OPEN_COMPANIONS_KEY = new KeyMapping(
            KEY_OPEN_COMPANIONS, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_C, CATEGORY);
    public static final KeyMapping OPEN_PETS_KEY = new KeyMapping(
            KEY_OPEN_PETS, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_UNKNOWN, CATEGORY);
    public static final KeyMapping OPEN_FACTIONS_KEY = new KeyMapping(
            KEY_OPEN_FACTIONS, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_F, CATEGORY);
    public static final KeyMapping OPEN_LIBRARY_KEY = new KeyMapping(
            KEY_OPEN_LIBRARY, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_L, CATEGORY);
    public static final KeyMapping OPEN_HALL_KEY = new KeyMapping(
            KEY_OPEN_HALL, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_H, CATEGORY);
    public static final KeyMapping OPEN_INSIGHTS_KEY = new KeyMapping(
            KEY_OPEN_INSIGHTS, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_I, CATEGORY);
    public static final KeyMapping OPEN_MARTIAL_KEY = new KeyMapping(
            KEY_OPEN_MARTIAL, KeyConflictContext.IN_GAME,
            InputConstants.Type.KEYSYM, GLFW.GLFW_KEY_M, CATEGORY);

    @Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
    public static class ClientModEvents {
        @SubscribeEvent
        public static void onKeyRegister(RegisterKeyMappingsEvent event) {
            event.register(CAST_SPELL_KEY);
            event.register(OPEN_GRIMOIRE_KEY);
            event.register(OPEN_STATS_KEY);
            event.register(OPEN_COMPANIONS_KEY);
            event.register(OPEN_PETS_KEY);
            event.register(OPEN_FACTIONS_KEY);
            event.register(OPEN_LIBRARY_KEY);
            event.register(OPEN_HALL_KEY);
            event.register(OPEN_INSIGHTS_KEY);
            event.register(OPEN_MARTIAL_KEY);
        }
    }

    @Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID, value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.FORGE)
    public static class ClientForgeEvents {
        @SubscribeEvent
        public static void onKeyInput(InputEvent.Key event) {
            Minecraft mc = Minecraft.getInstance();
            if (mc.player == null || mc.screen != null) return;

            if (OPEN_STATS_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.PlayerStatsScreen());
                return;
            }
            if (OPEN_GRIMOIRE_KEY.consumeClick()) {
                mc.setScreen(new GrimoireScreen());
                return;
            }
            if (OPEN_COMPANIONS_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.NPCCompanionScreen());
                return;
            }
            if (OPEN_PETS_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.PetManagementScreen());
                return;
            }
            if (OPEN_FACTIONS_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.FactionOverviewScreen());
                return;
            }
            if (OPEN_LIBRARY_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.WeaveLibraryScreen());
                return;
            }
            if (OPEN_HALL_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.HallOfHeroesScreen());
                return;
            }
            if (OPEN_INSIGHTS_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.InsightSpendScreen());
                return;
            }
            if (OPEN_MARTIAL_KEY.consumeClick()) {
                mc.setScreen(new com.eotw.weave.client.gui.MartialArtCreatorScreen());
                return;
            }
            if (CAST_SPELL_KEY.consumeClick()) {
                boolean hasSpell = mc.player.getCapability(GrimoireProvider.GRIMOIRE)
                        .map(GrimoireData::hasSelectedSpell)
                        .orElse(false);
                if (!hasSpell) {
                    mc.player.displayClientMessage(
                            Component.literal("No spell selected. Open Grimoire (G) to prepare one."), true);
                    return;
                }
                ItemStack mainHand = mc.player.getMainHandItem();
                ItemStack offHand = mc.player.getOffhandItem();
                boolean hasMedium = mainHand.getItem() instanceof MediumItem ||
                        offHand.getItem() instanceof MediumItem;
                if (!hasMedium) {
                    boolean canBareCast = mc.player.getCapability(PlayerAuraProvider.PLAYER_AURA)
                            .map(aura -> aura.getRank().ordinal() >= AuraRank.BRONZE.ordinal())
                            .orElse(false);
                    if (!canBareCast) {
                        mc.player.displayClientMessage(
                                Component.literal("You need an Aura focus to cast without a medium."), true);
                        return;
                    }
                }
                SpellDNA dna = mc.player.getCapability(GrimoireProvider.GRIMOIRE)
                        .map(GrimoireData::getSelectedSpell)
                        .orElse(new SpellDNA());
                int effectiveCircle = mc.player.getCapability(PlayerAtomProvider.PLAYER_ATOM)
                        .map(atomData -> {
                            float maxFluency = 0f;
                            for (var entry : dna.getAtoms().entrySet()) {
                                maxFluency = Math.max(maxFluency, atomData.getFluency(entry.getKey()));
                            }
                            for (int i = MagicCircle.values().length - 1; i >= 0; i--) {
                                if (maxFluency >= MagicCircle.values()[i].getFluencyRequired()) return i + 1;
                            }
                            return 1;
                        }).orElse(1);
                MagicCircle magicCircle = MagicCircle.fromLevel(effectiveCircle);
                boolean useMainHand = mainHand.getItem() instanceof MediumItem || mainHand.isEmpty();
                WeaveMinigameScreen.openOrCastDirect(magicCircle, useMainHand);
            }
        }
    }
}
