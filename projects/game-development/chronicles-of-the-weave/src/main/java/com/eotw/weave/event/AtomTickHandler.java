package com.eotw.weave.event;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.core.Atom;
import net.minecraft.core.Holder;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.biome.Biome;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.HashMap;
import java.util.Map;
import java.util.Random;

/**
 * Handles passive atom fluency gain from standing in biomes.
 * Every 10 minutes (12000 ticks) of standing in a biome gives +0.001 to that biome's atoms.
 * Also gives +0.0005 per spell cast (handled in SpellCaster).
 */
@Mod.EventBusSubscriber(modid = WeaveMod.MOD_ID)
public class AtomTickHandler {

    /** Track accumulated ticks per player per atom for biome-based gain */
    private static final Map<java.util.UUID, Map<Atom, Integer>> atomStandingTime = new HashMap<>();

    /** Ticks needed for one passive gain tick (10 minutes = 12000 ticks) */
    private static final int TICKS_PER_GAIN = 12000;

    /** Amount of fluency gained per tick */
    private static final float GAIN_PER_TICK = 0.001f;

    @SubscribeEvent
    public static void onPlayerTick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        if (!(event.player instanceof ServerPlayer player)) return;

        // Only track every 100 ticks (5 seconds) to reduce overhead
        if (player.tickCount % 100 != 0) return;

        ServerLevel level = player.serverLevel();
        Holder<Biome> biomeHolder = level.getBiome(player.blockPosition());
        Biome biome = biomeHolder.value();

        // Get biome atoms from the biome's registry name
        ResourceLocation biomeId = level.registryAccess().registryOrThrow(net.minecraft.core.registries.Registries.BIOME).getKey(biome);
        if (biomeId == null) return;

        Map<Atom, Float> biomeAtoms = getBiomeAtoms(biomeId);

        java.util.UUID uuid = player.getUUID();
        Map<Atom, Integer> playerTimes = atomStandingTime.computeIfAbsent(uuid, k -> new HashMap<>());

        for (Map.Entry<Atom, Float> entry : biomeAtoms.entrySet()) {
            Atom atom = entry.getKey();
            int accumulated = playerTimes.getOrDefault(atom, 0) + 100; // Add 100 ticks (5 seconds)
            playerTimes.put(atom, accumulated);

            if (accumulated >= TICKS_PER_GAIN) {
                playerTimes.put(atom, accumulated - TICKS_PER_GAIN);
                player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(data -> {
                    data.addFluency(atom, GAIN_PER_TICK);
                });
            }
        }
    }

    /**
     * Map a biome to its atom composition.
     * Based on the vanilla biome types.
     */
    private static Map<Atom, Float> getBiomeAtoms(ResourceLocation biomeId) {
        Map<Atom, Float> atoms = new HashMap<>();
        String path = biomeId.getPath();

        // Desert / Mesa / Badlands
        if (path.contains("desert") || path.contains("badlands") || path.contains("mesa")) {
            atoms.put(Atom.FIRE, 0.40f);
            atoms.put(Atom.EARTH, 0.30f);
            atoms.put(Atom.AIR, 0.15f);
        }
        // Ocean / River / Beach
        else if (path.contains("ocean") || path.contains("river") || path.contains("beach")) {
            atoms.put(Atom.WATER, 0.50f);
            atoms.put(Atom.ICE, 0.10f);
        }
        // Forest / Taiga / Jungle
        else if (path.contains("forest") || path.contains("taiga") || path.contains("jungle")) {
            atoms.put(Atom.WOOD, 0.30f);
            atoms.put(Atom.LIFE, 0.25f);
            atoms.put(Atom.EARTH, 0.15f);
        }
        // Plains / Meadow
        else if (path.contains("plains") || path.contains("meadow")) {
            atoms.put(Atom.LIFE, 0.25f);
            atoms.put(Atom.AIR, 0.20f);
            atoms.put(Atom.EARTH, 0.15f);
        }
        // Mountains / Peaks
        else if (path.contains("mountain") || path.contains("peak")) {
            atoms.put(Atom.EARTH, 0.35f);
            atoms.put(Atom.CRYSTAL, 0.20f);
            atoms.put(Atom.AIR, 0.20f);
        }
        // Swamp
        else if (path.contains("swamp")) {
            atoms.put(Atom.POISON, 0.30f);
            atoms.put(Atom.WATER, 0.25f);
            atoms.put(Atom.DEATH, 0.15f);
        }
        // Nether
        else if (path.contains("nether") || path.contains("crimson") || path.contains("warped") || path.contains("basalt")) {
            atoms.put(Atom.FIRE, 0.40f);
            atoms.put(Atom.DEATH, 0.25f);
            atoms.put(Atom.BLOOD, 0.15f);
        }
        // End
        else if (path.contains("end") || path.contains("the_end")) {
            atoms.put(Atom.VOID, 0.40f);
            atoms.put(Atom.SPACE, 0.25f);
            atoms.put(Atom.CHAOS, 0.15f);
        }
        // Deep Dark
        else if (path.contains("deep_dark") || path.contains("deep")) {
            atoms.put(Atom.SHADOW, 0.30f);
            atoms.put(Atom.CRYSTAL, 0.20f);
            atoms.put(Atom.VOID, 0.15f);
        }
        // Snow / Ice
        else if (path.contains("snow") || path.contains("ice") || path.contains("frozen")) {
            atoms.put(Atom.ICE, 0.40f);
            atoms.put(Atom.WATER, 0.20f);
        }
        // Mushroom
        else if (path.contains("mushroom")) {
            atoms.put(Atom.LIFE, 0.30f);
            atoms.put(Atom.SPIRIT, 0.20f);
            atoms.put(Atom.POISON, 0.10f);
        }
        // Default: balanced
        else {
            atoms.put(Atom.EARTH, 0.15f);
            atoms.put(Atom.AIR, 0.15f);
            atoms.put(Atom.LIFE, 0.10f);
        }

        return atoms;
    }
}