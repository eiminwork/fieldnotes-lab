import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().transform(v => v.toLowerCase().trim()),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(1).max(50).transform(v => v.trim()),
});

export const loginSchema = z.object({
  email: z.string().email().transform(v => v.toLowerCase().trim()),
  password: z.string().min(1),
});

export const storyActionSchema = z.object({
  action: z.string().min(1).max(2000),
  storySummary: z.string().optional().default(''),
  characterAnchorImage: z.string().optional().default(''),
  recentHistory: z.array(z.string()).optional().default([]),
  characterDescription: z.string().optional().default('A wandering cultivator of the Murim'),
  cellId: z.string().optional().default(''),
  playerId: z.string().optional().default(''),
  cellX: z.number().optional(),
  cellY: z.number().optional(),
  forcePremium: z.boolean().optional(),
  forceMasterpiece: z.boolean().optional(),
  isRoulette: z.boolean().optional(),
});

export const travelSchema = z.object({
  cellX: z.number(),
  cellY: z.number(),
  playerId: z.string().min(1),
});

export const characterCreateSchema = z.object({
  concept: z.string().min(1).max(2000),
  realm: z.enum(['murim', 'magic', 'modern']).optional().default('murim'),
  playerId: z.string().optional(),
});

export const checkoutSchema = z.object({
  playerId: z.string().min(1),
  packId: z.string().optional(),
  subscriptionTier: z.enum(['brush_disciple', 'inkweaver', 'chosen']).optional(),
});