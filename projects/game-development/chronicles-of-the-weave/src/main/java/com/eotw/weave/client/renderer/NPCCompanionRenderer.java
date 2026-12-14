package com.eotw.weave.client.renderer;

import com.eotw.weave.WeaveMod;
import com.eotw.weave.entity.NPCCompanionEntity;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.HumanoidMobRenderer;
import net.minecraft.resources.ResourceLocation;

public class NPCCompanionRenderer extends HumanoidMobRenderer<NPCCompanionEntity, HumanoidModel<NPCCompanionEntity>> {
    private static final ResourceLocation TEXTURE = new ResourceLocation(WeaveMod.MOD_ID, "textures/entity/npc_companion.png");

    public NPCCompanionRenderer(EntityRendererProvider.Context context) {
        super(context, new HumanoidModel<>(context.bakeLayer(ModelLayers.PLAYER)), 0.5F);
    }

    @Override
    public ResourceLocation getTextureLocation(NPCCompanionEntity entity) {
        return TEXTURE;
    }
}