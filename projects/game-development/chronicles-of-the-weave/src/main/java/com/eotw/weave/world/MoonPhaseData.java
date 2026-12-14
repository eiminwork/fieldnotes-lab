package com.eotw.weave.world;

import com.eotw.weave.WeaveMod;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

/**
 * Moon Phase Data — 8-phase cycle advancing 1 phase per 3 in-game days.
 * Magic damage bonus and spawn bias per phase.
 * Persists through world saves.
 */
public class MoonPhaseData extends SavedData {
    private int currentPhase = 0; // 0-7
    private long lastAdvanceTime = 0;

    // 8 phases
    public static final String[] PHASE_NAMES = {
        "🌑 New Moon", "🌒 Waxing Crescent", "🌓 First Quarter", "🌔 Waxing Gibbous",
        "🌕 Full Moon", "🌖 Waning Gibbous", "🌗 Last Quarter", "🌘 Waning Crescent"
    };

    // Magic damage bonus per phase: 0, +10%, +20%, +35%, +50%, +35%, +20%, +10%
    public static final float[] DAMAGE_BONUS = {
        0f, 0.10f, 0.20f, 0.35f, 0.50f, 0.35f, 0.20f, 0.10f
    };

    // Spawn bias per phase (index of Atom enum or -1 for none)
    public static final String[] SPAWN_BIAS = {
        "SHADOW", "AIR", "WATER", "FIRE", "LIGHT", "EARTH", "WOOD", "LIFE"
    };

    public MoonPhaseData() {}

    public int getCurrentPhase() { return currentPhase; }

    public float getDamageBonus() { return DAMAGE_BONUS[currentPhase]; }

    public String getSpawnBias() { return SPAWN_BIAS[currentPhase]; }

    public String getPhaseName() { return PHASE_NAMES[currentPhase]; }

    /** Advance by 1 phase, wrapping at 8. Called every 3 in-game days. */
    public void advancePhase() {
        currentPhase = (currentPhase + 1) % 8;
        setDirty();
    }

    /** Full moon check (phase 4) */
    public boolean isFullMoon() { return currentPhase == 4; }

    /** New moon check (phase 0) */
    public boolean isNewMoon() { return currentPhase == 0; }

    @Override
    public CompoundTag save(CompoundTag tag) {
        tag.putInt("CurrentPhase", currentPhase);
        tag.putLong("LastAdvanceTime", lastAdvanceTime);
        return tag;
    }

    public static MoonPhaseData create() { return new MoonPhaseData(); }

    public static MoonPhaseData load(CompoundTag tag) {
        MoonPhaseData data = new MoonPhaseData();
        data.currentPhase = tag.getInt("CurrentPhase");
        data.lastAdvanceTime = tag.getLong("LastAdvanceTime");
        return data;
    }

    private static final String DATA_NAME = WeaveMod.MOD_ID + "_moon_phase";

    public static MoonPhaseData get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(MoonPhaseData::load, MoonPhaseData::create, DATA_NAME);
    }

    /** Call from world load event */
    public static MoonPhaseData getOrCreate(ServerLevel level) {
        return get(level);
    }

    /** Call from world tick to auto-advance every 3 in-game days (36000 ticks per phase) */
    public static void tick(ServerLevel level) {
        MoonPhaseData data = get(level);
        long gameTime = level.getGameTime();
        if (data.lastAdvanceTime == 0) {
            data.lastAdvanceTime = gameTime;
            data.setDirty();
        }
        // Advance every 36000 ticks (~3 Minecraft days)
        if (gameTime - data.lastAdvanceTime >= 36000) {
            data.advancePhase();
            data.lastAdvanceTime = gameTime;
            data.setDirty();
        }
    }
}