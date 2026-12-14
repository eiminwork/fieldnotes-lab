package com.eotw.weave.network.packet;

import com.eotw.weave.client.gui.RaceSelectionScreen;
import com.eotw.weave.core.Race;
import net.minecraft.client.Minecraft;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

public class OpenRaceSelectionS2CPacket {
    private final List<String> raceNames;

    public OpenRaceSelectionS2CPacket(List<Race> races) {
        this.raceNames = new ArrayList<>();
        for (Race r : races) raceNames.add(r.name());
    }

    public OpenRaceSelectionS2CPacket(FriendlyByteBuf buf) {
        int count = buf.readInt();
        this.raceNames = new ArrayList<>(count);
        for (int i = 0; i < count; i++) raceNames.add(buf.readUtf());
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeInt(raceNames.size());
        for (String name : raceNames) buf.writeUtf(name);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            List<Race> races = new ArrayList<>();
            for (String name : raceNames) {
                try { races.add(Race.valueOf(name)); }
                catch (IllegalArgumentException ignored) {}
            }
            DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () ->
                    Minecraft.getInstance().setScreen(new RaceSelectionScreen(races))
            );
        });
        return true;
    }
}
