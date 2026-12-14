package com.eotw.weave.network.packet;

import com.eotw.weave.capability.RaceProvider;
import com.eotw.weave.capability.PlayerAtomProvider;
import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.Race;
import com.eotw.weave.core.SpellDNA;
import com.eotw.weave.network.NetworkHandler;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class RaceSelectC2SPacket {
    private final String raceName;

    public RaceSelectC2SPacket(Race race) { this.raceName = race.name(); }

    public RaceSelectC2SPacket(FriendlyByteBuf buf) { this.raceName = buf.readUtf(); }

    public void toBytes(FriendlyByteBuf buf) { buf.writeUtf(raceName); }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer player = ctx.getSender();
            if (player == null) return;

            player.getCapability(RaceProvider.RACE).ifPresent(raceData -> {
                if (raceData.hasChosen()) return;

                Race race;
                try { race = Race.valueOf(raceName); }
                catch (IllegalArgumentException e) { return; }

                long worldSeed = player.serverLevel().getSeed();
                long playerMost = player.getUUID().getMostSignificantBits();
                if (!Race.selectPoolFor(worldSeed, playerMost).contains(race)) return;

                raceData.chooseRace(race);

                // 1. Apply atom bonuses
                player.getCapability(PlayerAtomProvider.PLAYER_ATOM).ifPresent(atomData -> {
                    for (Race.AtomBonus bonus : race.getAtomBonuses()) {
                        atomData.addFluency(bonus.atom(), bonus.bonus());
                    }
                    NetworkHandler.syncAtomData(player);
                });

                // 2. Add starter spell to Grimoire (player‑based)
                player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                    SpellDNA starter = race.getStarterSpell().build(race.getAtomBonuses()[0].bonus());
                    grimoire.addSpell(starter);
                    grimoire.setSelectedSpell(starter);
                    NetworkHandler.syncGrimoire(player);
                });

                // 3. Notify player
                player.sendSystemMessage(Component.literal(
                        "You are " + race.getDisplayName() + ". " + race.getTraitName() + " awakens within you."
                ));

                // 4. Sync everything else (just in case)
                NetworkHandler.syncAll(player);
            });
        });
        return true;
    }
}