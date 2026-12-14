package com.eotw.weave.magic;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.SpellBehavior;
import com.eotw.weave.core.SpellForm;
import com.eotw.weave.core.SpellDNA;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.*;

/**
 * Tome Study System — handles real-time study of spell tomes.
 * Players place a tome in the library, study timer ticks, and upon completion
 * the form/behavior is permanently unlocked.
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class TomeStudySystem {

    private static final Map<UUID, StudySession> activeStudies = new HashMap<>();

    public static class StudySession {
        public String tomeId;
        public long startTime;
        public long durationMinutes;
        public int insightCost;
        public boolean isForm;

        public StudySession(String tomeId, long durationMinutes, int insightCost, boolean isForm) {
            this.tomeId = tomeId;
            this.startTime = System.currentTimeMillis();
            this.durationMinutes = durationMinutes;
            this.insightCost = insightCost;
            this.isForm = isForm;
        }
    }

    public static boolean startStudy(ServerPlayer player, ItemStack tomeStack) {
        CompoundTag tag = tomeStack.getTag();
        if (tag == null || !tag.contains("TomeType")) return false;

        String tomeId = tag.getString("TomeId");
        boolean isForm = "form".equals(tag.getString("TomeType"));
        String name = tag.getString("TomeName");

        // Get duration and cost from the form/behavior
        long duration;
        int insightCost;
        if (isForm) {
            SpellForm form = SpellForm.fromString(name);
            duration = switch (form.getUnlockCircle()) {
                case 1, 2 -> 10;
                case 3 -> 60;
                case 4 -> 120;
                case 5 -> 180;
                case 6 -> 360;
                case 7 -> 720;
                default -> 10;
            };
            insightCost = switch (form.getUnlockCircle()) {
                case 1, 2 -> 20;
                case 3 -> 50;
                case 4 -> 75;
                case 5 -> 100;
                case 6 -> 200;
                case 7 -> 500;
                default -> 20;
            };
        } else {
            SpellBehavior behavior = SpellBehavior.fromString(name);
            duration = behavior.isRequiresTome() ? 120 : 10;
            insightCost = behavior.isRequiresTome() ? 100 : 30;
        }

        // Check if player has enough insight
        boolean hasInsight = player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(g -> g.getInsight() >= insightCost)
                .orElse(false);
        if (!hasInsight) {
            player.sendSystemMessage(Component.literal("§cNot enough Insight! Need " + insightCost + "."));
            return false;
        }

        // Start study
        activeStudies.put(player.getUUID(), new StudySession(tomeId, duration, insightCost, isForm));
        player.sendSystemMessage(Component.literal("§bStudy started! " + duration + " minutes remaining."));
        return true;
    }

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        UUID uuid = player.getUUID();
        if (!activeStudies.containsKey(uuid)) return;

        StudySession session = activeStudies.get(uuid);
        long elapsed = System.currentTimeMillis() - session.startTime;
        long elapsedMinutes = elapsed / 60000;

        if (elapsedMinutes >= session.durationMinutes) {
            // Study complete!
            activeStudies.remove(uuid);
            player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                // Deduct insight
                // Create a SpellDNA from the learned form/behavior and add it
                SpellDNA learned = new SpellDNA();
                if (session.isForm) {
                    SpellForm form = SpellForm.fromString(session.tomeId);
                    learned.setForm(form.name());
                    player.sendSystemMessage(Component.literal("§6✦ Learned: " + form.getDisplayName() + " form!"));
                } else {
                    SpellBehavior behavior = SpellBehavior.fromString(session.tomeId);
                    learned.setBehavior(behavior.name());
                    player.sendSystemMessage(Component.literal("§6✦ Learned: " + behavior.getDisplayName() + " behavior!"));
                }
            });
            player.sendSystemMessage(Component.literal("§bStudy complete!"));
        } else if (player.tickCount % 1200 == 0) {
            // Send progress every minute
            long remaining = session.durationMinutes - elapsedMinutes;
            player.sendSystemMessage(Component.literal("§7Study progress: " + remaining + " minutes left..."));
        }
    }
}