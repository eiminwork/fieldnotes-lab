package com.eotw.weave;

import com.mojang.logging.LogUtils;
import com.eotw.weave.command.ItemCommands;
import com.eotw.weave.entity.NPCCompanionEntity;
import com.eotw.weave.network.NetworkHandler;
import com.eotw.weave.registry.ItemRegistry;
import com.eotw.weave.registry.EntityRegistry;
import com.eotw.weave.world.DynamicDifficulty;
import com.eotw.weave.world.GlobalEventData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.EntityAttributeCreationEvent;
import net.minecraftforge.event.server.ServerStartingEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLCommonSetupEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import org.slf4j.Logger;

@Mod(WeaveMod.MOD_ID)
public class WeaveMod {
    public static final String MOD_ID = "weave";
    private static final Logger LOGGER = LogUtils.getLogger();

    private int tickCounter = 0;

    public WeaveMod() {
        IEventBus modEventBus = FMLJavaModLoadingContext.get().getModEventBus();

        modEventBus.addListener(this::commonSetup);
        modEventBus.addListener(this::addCreative);

        MinecraftForge.EVENT_BUS.register(this);

        ItemRegistry.ITEMS.register(modEventBus);
        EntityRegistry.ENTITIES.register(modEventBus);
    }

    private void addCreative(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.TOOLS_AND_UTILITIES) {
            event.accept(ItemRegistry.SPELL_TOME);
        }
    }

    private void commonSetup(final FMLCommonSetupEvent event) {
        event.enqueueWork(NetworkHandler::register);
        LOGGER.info("Chronicles of the Weave — mod initialized");
    }

    @SubscribeEvent
    public static void onEntityAttributeCreation(EntityAttributeCreationEvent event) {
        event.put(EntityRegistry.NPC_COMPANION.get(), NPCCompanionEntity.createAttributes().build());
    }

    @SubscribeEvent
    public void onServerStarting(ServerStartingEvent event) {
        LOGGER.info("Chronicles of the Weave — server starting");
        ItemCommands.register(event.getServer().getCommands().getDispatcher());
    }

    @SubscribeEvent
    public void onServerTick(TickEvent.ServerTickEvent event) {
        if (event.phase == TickEvent.Phase.END) {
            tickCounter++;
            // Run global event/system ticks every 20 ticks (1 second) to save performance
            if (tickCounter % 20 == 0) {
                var server = net.minecraftforge.server.ServerLifecycleHooks.getCurrentServer();
                if (server != null) {
                    for (ServerLevel level : server.getAllLevels()) {
                        if (level.dimension() == net.minecraft.world.level.Level.OVERWORLD) {
                            // Global Events (Weave Fractures)
                            var globalData = GlobalEventData.get(level);
                            globalData.tick(level);
                        }
                    }
                }
            }
            // Dynamic difficulty check every 24000 ticks (1 minecraft day)
            if (tickCounter % 24000 == 0) {
                var server = net.minecraftforge.server.ServerLifecycleHooks.getCurrentServer();
                if (server != null) {
                    for (ServerLevel level : server.getAllLevels()) {
                        if (level.dimension() == net.minecraft.world.level.Level.OVERWORLD) {
                            var diff = DynamicDifficulty.get(level);
                            diff.onDayPassed();
                        }
                    }
                }
            }
        }
    }
}
