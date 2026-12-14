package com.eotw.weave.network.packet;

import com.eotw.weave.capability.ManaProvider;
import net.minecraft.client.Minecraft;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraftforge.network.NetworkEvent;

import java.util.function.Supplier;

public class ManaSyncS2CPacket {
    private final float currentMana;
    private final float maxMana;

    public ManaSyncS2CPacket(float currentMana, float maxMana) {
        this.currentMana = currentMana;
        this.maxMana = maxMana;
    }

    public ManaSyncS2CPacket(FriendlyByteBuf buf) {
        this.currentMana = buf.readFloat();
        this.maxMana = buf.readFloat();
    }

    public void toBytes(FriendlyByteBuf buf) {
        buf.writeFloat(currentMana);
        buf.writeFloat(maxMana);
    }

    public boolean handle(Supplier<NetworkEvent.Context> supplier) {
        NetworkEvent.Context context = supplier.get();
        context.enqueueWork(() -> {
            if (Minecraft.getInstance().player != null) {
                Minecraft.getInstance().player.getCapability(ManaProvider.MANA).ifPresent(data -> {
                    data.setCurrentMana(currentMana);
                    data.setMaxMana(maxMana);
                });
            }
        });
        return true;
    }
}