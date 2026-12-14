package com.eotw.weave.core;

import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.capability.PlayerAuraProvider;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.LivingEntity;

/**
 * Computes a rarity score from world + player + entity conditions.
 * Higher score = rarer outcome. Rarity is NOT random — it's a measurement
 * of how many improbable conditions aligned.
 *
 * Conditions that add to the score:
 * - Blood Moon phase
 * - Chunk contains a geode
 * - Player has atom fluency > 0.8
 * - Biome is rare (badlands, mushroom, deep dark, etc.)
 * - Player has 10+ consecutive flawless casts
 * - Nearby pets have bond > 800
 * - Player faction reputation is Exalted
 * - World age > 365 in-game days
 * - Player has discovered 5+ composites
 * - Player aura rank is Saint
 * - Creature's depth (distance from spawn) is high
 * - Player is below Y=20 or above Y=200
 */
public final class RarityScoreEngine {
    private RarityScoreEngine() {}

    /**
     * Compute a rarity score for an entity spawn / drop event.
     * Returns a score 0-7+ which maps to Rarity.fromScore().
     */
    public static int computeScore(ServerPlayer player, ServerLevel level, LivingEntity target) {
        int score = 0;

        // 1. Player atom mastery (> 0.8 in any atom)
        score += player.getCapability(PlayerAtomProvider.PLAYER_ATOM)
                .map(atoms -> {
                    boolean hasMastery = atoms.getAtomFluencies().values().stream()
                            .anyMatch(f -> f > 0.8f);
                    return hasMastery ? 1 : 0;
                }).orElse(0);

        // 2. Player has discovered 5+ composites (magic diversity)
        score += player.getCapability(GrimoireProvider.GRIMOIRE)
                .map(g -> g.getDiscoveredComposites().size() >= 5 ? 1 : 0)
                .orElse(0);

        // 3. Player aura rank is Saint
        score += player.getCapability(PlayerAuraProvider.PLAYER_AURA)
                .map(a -> a.getRank() == AuraRank.SAINT ? 1 : 0)
                .orElse(0);

        // 4. World age > 365 in-game days
        if (level.getGameTime() > 365L * 24000L) {
            score++;
        }

        // 5. Depth bonus — distance from world center
        int distanceFromSpawn = (int) Math.sqrt(
                player.getX() * player.getX() + player.getZ() * player.getZ()
        );
        if (distanceFromSpawn > 10000) score++;
        if (distanceFromSpawn > 50000) score++;

        // 6. Y-level bonus (deep underground or very high)
        double y = player.getY();
        if (y < 20 || y > 200) score++;

        // 7. Biome rarity (approximate — checks biome name for known rare ones)
        String biomeName = level.getBiome(player.blockPosition())
                .unwrapKey().map(k -> k.location().getPath()).orElse("");
        if (biomeName.contains("deep_dark") || biomeName.contains("end") ||
            biomeName.contains("badlands") || biomeName.contains("mushroom") ||
            biomeName.contains("jungle") || biomeName.contains("cherry") ||
            biomeName.contains("desert")) {
            score++;
        }

        return score;
    }

    /**
     * Simplified version for non-player events (natural spawns, etc.)
     */
    public static int computeNaturalScore(ServerLevel level, double x, double y, double z) {
        int score = 0;

        // World age
        if (level.getGameTime() > 365L * 24000L) score++;
        if (level.getGameTime() > 1000L * 24000L) score++;

        // Distance from spawn
        int distance = (int) Math.sqrt(x * x + z * z);
        if (distance > 10000) score++;
        if (distance > 50000) score++;

        // Y-level
        if (y < 20 || y > 200) score++;

        // Biome rarity
        String biomeName = level.getBiome(new net.minecraft.core.BlockPos((int)x, (int)y, (int)z))
                .unwrapKey().map(k -> k.location().getPath()).orElse("");
        if (biomeName.contains("deep_dark") || biomeName.contains("end") ||
            biomeName.contains("mushroom") || biomeName.contains("jungle") ||
            biomeName.contains("badlands")) {
            score++;
        }

        return score;
    }

    /**
     * Roll against a probability threshold to determine if a specific event triggers.
     * Higher score = higher threshold = rarer event occurs.
     */
    public static boolean rollAgainst(int score, float baseChance) {
        float threshold = baseChance + score * 0.1f;
        return Math.random() < threshold;
    }
}