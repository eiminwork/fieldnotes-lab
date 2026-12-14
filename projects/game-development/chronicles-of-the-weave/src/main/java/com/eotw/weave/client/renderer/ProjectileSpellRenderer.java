package com.eotw.weave.client.renderer;

import com.eotw.weave.entity.ProjectileSpellEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.resources.ResourceLocation;

public class ProjectileSpellRenderer extends EntityRenderer<ProjectileSpellEntity> {
    public ProjectileSpellRenderer(EntityRendererProvider.Context context) {
        super(context);
    }

    @Override
    public void render(ProjectileSpellEntity entity, float entityYaw, float partialTicks, PoseStack poseStack,
                       MultiBufferSource buffer, int packedLight) {
        poseStack.pushPose();
        poseStack.scale(0.6f, 0.6f, 0.6f);
        // Particle trail handles most visuals; keep a subtle billboard scale for hitbox visibility in dev
        poseStack.popPose();
        super.render(entity, entityYaw, partialTicks, poseStack, buffer, packedLight);
    }

    @Override
    public ResourceLocation getTextureLocation(ProjectileSpellEntity entity) {
        return new ResourceLocation("minecraft", "textures/particle/generic_0.png");
    }
}
