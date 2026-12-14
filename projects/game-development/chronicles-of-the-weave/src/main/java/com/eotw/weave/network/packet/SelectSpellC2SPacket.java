package com.eotw.weave.network.packet;

import com.eotw.weave.capability.GrimoireProvider;
import com.eotw.weave.core.SpellDNA;   // <-- ADD THIS
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.ServerPlayer;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class SelectSpellC2SPacket {
    private final int spellIndex;

    public SelectSpellC2SPacket(int spellIndex) {
        this.spellIndex = spellIndex;
    }

    public SelectSpellC2SPacket(FriendlyByteBuf buf) {
        this.spellIndex = buf.readInt();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeInt(spellIndex);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context ctx = supplier.get();
        ctx.enqueueWork(() -> {
            ServerPlayer player = ctx.getSender();
            if (player == null) return;
            player.getCapability(GrimoireProvider.GRIMOIRE).ifPresent(grimoire -> {
                if (spellIndex >= 0 && spellIndex < grimoire.getKnownSpells().size()) {
                    SpellDNA selected = grimoire.getKnownSpells().get(spellIndex);
                    grimoire.setSelectedSpell(selected);
                }
            });
        });
        return true;
    }
}