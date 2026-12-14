package com.eotw.weave.event;

import com.eotw.weave.capability.CompanionData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.player.Player;

import java.util.List;
/**
 * Offline Simulation for NPC Companions.
 * Runs every real-world hour for up to 10 companions per player.
 * Simulates combat, discovery, and rest encounters.
 */
public class OfflineSimHandler {
    private static final long TICKS_PER_HOUR = 72000; // 20 ticks/sec * 60 sec/min * 60 min/hr

    /**
     * Run offline simulation for a player's companions.
     * Called when a player logs in or on a scheduled server tick.
     */
    public static void simulateForPlayer(Player player, List<CompanionData> companions, ServerLevel level) {
        long currentTick = level.getGameTime();
        int simulatedCount = 0;

        for (CompanionData companion : companions) {
            if (simulatedCount >= 10) break; // Max 10 per player

            long lastTick = companion.getLastSimulationTick();
            if (lastTick == 0) {
                companion.setLastSimulationTick(currentTick);
                continue;
            }

            long elapsedTicks = currentTick - lastTick;
            int hoursPassed = (int) (elapsedTicks / TICKS_PER_HOUR);
            if (hoursPassed <= 0) continue;

            // Simulate each hour
            for (int hour = 0; hour < Math.min(hoursPassed, 24); hour++) {
                simulateHour(companion, level);
            }

            companion.setLastSimulationTick(currentTick);
            simulatedCount++;
        }
    }

    private static void simulateHour(CompanionData companion, ServerLevel level) {
        if (!companion.isAlive()) return;

        RandomSource random = level.random;
        float roll = random.nextFloat();

        // Check for death's door first
        if (companion.isAtDeathsDoor()) {
            // 50% chance to die if at death's door for more than 24 real hours
            if (random.nextFloat() < 0.5f) {
                companion.damage(999);
                return;
            }
            companion.setAtDeathsDoor(false);
            companion.heal(10);
            return;
        }

        // Encounter types
        if (roll < 0.40f) {
            // COMBAT (40%)
            simulateCombat(companion, random);
        } else if (roll < 0.70f) {
            // DISCOVERY (30%)
            simulateDiscovery(companion, random);
        } else {
            // REST (30%)
            simulateRest(companion, random);
        }

        companion.addDaySurvived();
    }

    private static void simulateCombat(CompanionData companion, RandomSource random) {
        int damage = 5 + random.nextInt(16);
        companion.damage(damage);

        if (!companion.isAlive()) {
            companion.setAtDeathsDoor(true);
            return;
        }

        // On hit, gain XP
        companion.addEvoPoints(1 + random.nextInt(3));

        // Chance to kill an enemy
        if (random.nextFloat() < 0.6f) {
            companion.addKill();
            companion.heal(2);
        }

        // Damage based on personality: more aggressive if pragmatic
        int pragmatism = companion.getAltruismScore();
        if (pragmatism > 60 && random.nextFloat() < 0.3f) {
            companion.addKill();
        }
    }

    private static void simulateDiscovery(CompanionData companion, RandomSource random) {
        // Gain atom fluency
        String[] atomNames = {"FIRE", "WATER", "EARTH", "AIR", "LIGHT", "LIFE", "DEATH", "THUNDER",
                "SPIRIT", "MIND", "BODY", "METAL", "ICE", "WOOD", "CRYSTAL", "SHADOW", "VOID", "ORDER", "CHAOS"};
        String chosenAtom = atomNames[random.nextInt(atomNames.length)];
        float gain = 0.005f + random.nextFloat() * 0.025f;
        companion.addAtomFluency(chosenAtom, gain);

        // Check for auto-discovering composite (2 atoms > 60%)
        long atomsAbove60 = companion.getAtoms().values().stream().filter(v -> v > 0.6f).count();
        if (atomsAbove60 >= 2 && random.nextFloat() < 0.1f) {
            companion.addEvoPoints(5);
        }
    }

    private static void simulateRest(CompanionData companion, RandomSource random) {
        companion.heal(10 + random.nextInt(15));

        // Small atom gain to all atoms
        for (String key : companion.getAtoms().keySet()) {
            float current = companion.getAtom(key);
            companion.addAtomFluency(key, 0.001f);
        }
    }
}