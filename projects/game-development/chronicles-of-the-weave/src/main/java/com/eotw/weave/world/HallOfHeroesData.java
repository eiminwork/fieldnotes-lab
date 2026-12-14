package com.eotw.weave.world;

import com.eotw.weave.WeaveMod;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.StringTag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.saveddata.SavedData;

import java.util.*;

/**
 * Server-wide Hall of Heroes tracking data.
 * Records Legendary+ events, boss kills, ascended players, and server firsts.
 */
public class HallOfHeroesData extends SavedData {
    private static final String DATA_NAME = WeaveMod.MOD_ID + "_hall_of_heroes";

    private final List<LegendaryEvent> legendaryEvents = new ArrayList<>();
    private final List<BossKillEntry> bossKills = new ArrayList<>();
    private final List<AscendedPlayer> ascendedPlayers = new ArrayList<>();
    private final Set<String> serverFirsts = new HashSet<>();

    public List<LegendaryEvent> getLegendaryEvents() { return legendaryEvents; }
    public List<BossKillEntry> getBossKills() { return bossKills; }
    public List<AscendedPlayer> getAscendedPlayers() { return ascendedPlayers; }
    public Set<String> getServerFirsts() { return serverFirsts; }

    public void recordLegendaryEvent(String description, String playerName, long timestamp) {
        legendaryEvents.add(0, new LegendaryEvent(description, playerName, timestamp));
        if (legendaryEvents.size() > 100) {
            legendaryEvents.remove(legendaryEvents.size() - 1);
        }
        setDirty();
    }

    public void recordBossKill(String bossName, String playerName, String rarity, float damageDealt, long timestamp) {
        bossKills.add(0, new BossKillEntry(bossName, playerName, rarity, damageDealt, timestamp));
        if (bossKills.size() > 200) {
            bossKills.remove(bossKills.size() - 1);
        }
        setDirty();
    }

    public void recordAscension(String playerName, int ascensionCount, long timestamp) {
        // Find existing entry or create new
        for (AscendedPlayer ap : ascendedPlayers) {
            if (ap.playerName.equals(playerName)) {
                ap.ascensionCount = ascensionCount;
                ap.lastAscension = timestamp;
                setDirty();
                return;
            }
        }
        ascendedPlayers.add(new AscendedPlayer(playerName, ascensionCount, timestamp));
        setDirty();
    }

    public boolean claimFirst(String firstId) {
        if (serverFirsts.contains(firstId)) return false;
        serverFirsts.add(firstId);
        setDirty();
        return true;
    }

    public boolean isFirst(String firstId) {
        return !serverFirsts.contains(firstId);
    }

    // ---- Record types ----

    public record LegendaryEvent(String description, String playerName, long timestamp) {
        public CompoundTag toTag() {
            CompoundTag tag = new CompoundTag();
            tag.putString("Description", description);
            tag.putString("Player", playerName);
            tag.putLong("Timestamp", timestamp);
            return tag;
        }
        public static LegendaryEvent fromTag(CompoundTag tag) {
            return new LegendaryEvent(
                tag.getString("Description"),
                tag.getString("Player"),
                tag.getLong("Timestamp")
            );
        }
    }

    public record BossKillEntry(String bossName, String playerName, String rarity, float damageDealt, long timestamp) {
        public CompoundTag toTag() {
            CompoundTag tag = new CompoundTag();
            tag.putString("BossName", bossName);
            tag.putString("Player", playerName);
            tag.putString("Rarity", rarity);
            tag.putFloat("Damage", damageDealt);
            tag.putLong("Timestamp", timestamp);
            return tag;
        }
        public static BossKillEntry fromTag(CompoundTag tag) {
            return new BossKillEntry(
                tag.getString("BossName"),
                tag.getString("Player"),
                tag.getString("Rarity"),
                tag.getFloat("Damage"),
                tag.getLong("Timestamp")
            );
        }
    }

    public static class AscendedPlayer {
        public String playerName;
        public int ascensionCount;
        public long lastAscension;

        public AscendedPlayer(String name, int count, long time) {
            this.playerName = name;
            this.ascensionCount = count;
            this.lastAscension = time;
        }

        public CompoundTag toTag() {
            CompoundTag tag = new CompoundTag();
            tag.putString("Name", playerName);
            tag.putInt("Count", ascensionCount);
            tag.putLong("LastAscension", lastAscension);
            return tag;
        }

        public static AscendedPlayer fromTag(CompoundTag tag) {
            return new AscendedPlayer(
                tag.getString("Name"),
                tag.getInt("Count"),
                tag.getLong("LastAscension")
            );
        }
    }

    // ---- SavedData ----

    public static HallOfHeroesData get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(HallOfHeroesData::new, HallOfHeroesData::new, DATA_NAME);
    }

    public HallOfHeroesData() {}

    public HallOfHeroesData(CompoundTag tag) {
        // Legendary events
        ListTag eventsList = tag.getList("LegendaryEvents", 10);
        for (int i = 0; i < eventsList.size(); i++) {
            legendaryEvents.add(LegendaryEvent.fromTag(eventsList.getCompound(i)));
        }
        // Boss kills
        ListTag bossList = tag.getList("BossKills", 10);
        for (int i = 0; i < bossList.size(); i++) {
            bossKills.add(BossKillEntry.fromTag(bossList.getCompound(i)));
        }
        // Ascended players
        ListTag ascList = tag.getList("AscendedPlayers", 10);
        for (int i = 0; i < ascList.size(); i++) {
            ascendedPlayers.add(AscendedPlayer.fromTag(ascList.getCompound(i)));
        }
        // Firsts
        ListTag firstsList = tag.getList("ServerFirsts", 8);
        for (int i = 0; i < firstsList.size(); i++) {
            serverFirsts.add(firstsList.getString(i));
        }
    }

    @Override
    public CompoundTag save(CompoundTag tag) {
        // Legendary events
        ListTag eventsList = new ListTag();
        for (LegendaryEvent e : legendaryEvents) {
            eventsList.add(e.toTag());
        }
        tag.put("LegendaryEvents", eventsList);

        // Boss kills
        ListTag bossList = new ListTag();
        for (BossKillEntry b : bossKills) {
            bossList.add(b.toTag());
        }
        tag.put("BossKills", bossList);

        // Ascended players
        ListTag ascList = new ListTag();
        for (AscendedPlayer a : ascendedPlayers) {
            ascList.add(a.toTag());
        }
        tag.put("AscendedPlayers", ascList);

        // Firsts
        ListTag firstsList = new ListTag();
        for (String f : serverFirsts) {
            firstsList.add(StringTag.valueOf(f));
        }
        tag.put("ServerFirsts", firstsList);

        return tag;
    }
}