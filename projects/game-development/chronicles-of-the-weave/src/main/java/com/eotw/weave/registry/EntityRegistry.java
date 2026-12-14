package com.eotw.weave.registry;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.entity.NPCCompanionEntity;
import com.eotw.weave.entity.ProjectileSpellEntity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public class EntityRegistry {
    public static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, WeaveMod.MOD_ID);

    public static final RegistryObject<EntityType<ProjectileSpellEntity>> SPELL_PROJECTILE = ENTITIES.register("spell_projectile",
            () -> EntityType.Builder.<ProjectileSpellEntity>of(ProjectileSpellEntity::new, MobCategory.MISC)
                    .sized(0.5F, 0.5F)
                    .clientTrackingRange(4)
                    .updateInterval(20)
                    .build("spell_projectile"));

    public static final RegistryObject<EntityType<NPCCompanionEntity>> NPC_COMPANION = ENTITIES.register("npc_companion",
            () -> EntityType.Builder.<NPCCompanionEntity>of(NPCCompanionEntity::new, MobCategory.CREATURE)
                    .sized(0.6F, 1.8F)
                    .clientTrackingRange(8)
                    .updateInterval(3)
                    .build("npc_companion"));

    public static void register(IEventBus eventBus) {
        ENTITIES.register(eventBus);
    }
}
