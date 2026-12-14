/**
 * Tokenmix API client - replaces Replicate for LLM + Image generation.
 * 
 * Environment: TOKENMIX_API_KEY
 * 
 * Image Pipeline:
 *   1. Flux-2-Pro: Generate base panel from prompt
 *   2. Flux-1-Kontext-Pro: Refine with character/location anchor for consistency
 * 
 * Available via env vars:
 *   TOKENMIX_API_KEY
 *   TOKENMIX_LLM_MODEL     (default: gpt-4o-mini)
 *   TOKENMIX_IMAGE_MODEL   (default: flux-2-pro)
 *   TOKENMIX_KONTEXT_MODEL (default: flux-1-kontext-pro)
 */
import axios from 'axios';
import { pollTask } from '@/lib/polling';

const BASE = process.env.TOKENMIX_API_BASE || 'https://api.tokenmix.ai/v1';
const IMAGE_BASE = process.env.TOKENMIX_IMAGE_BASE || 'https://api.tokenmix.ai/v1/images/generations';
const KEY = process.env.TOKENMIX_API_KEY;
const LLM_MODEL = process.env.TOKENMIX_LLM_MODEL || 'gpt-4o-mini';
const IMAGE_MODEL = process.env.TOKENMIX_IMAGE_MODEL || 'flux-2-pro';
const KONTEXT_MODEL = process.env.TOKENMIX_KONTEXT_MODEL || 'flux-1-kontext-pro';

export function hasTokenmixKey(): boolean {
  return !!KEY;
}

/**
 * Call Tokenmix chat-completion for narrative generation.
 */
export async function callTokenmixLLM(
  systemPrompt: string,
  userPrompt: string,
  options?: { maxTokens?: number; temperature?: number }
): Promise<string> {
  if (!KEY) throw new Error('[Tokenmix] No API key set');

  const response = await axios.post(
    `${BASE}/chat/completions`,
    {
      model: LLM_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: options?.maxTokens || 500,
      temperature: options?.temperature ?? 0.8,
    },
    {
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      timeout: 30000,
    }
  );

  const content = response.data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('[Tokenmix] Empty LLM response');
  return content;
}

/**
 * Step 1: Generate a base image via Flux-2-Pro.
 * Returns the image URL. Will poll async task if returned.
 * 
 * NOTE: For premium/masterpiece tiers, isPremium=true removes the hard timeout
 * so the image WILL be generated no matter how long it takes.
 */
export async function callTokenmixBaseImage(
  prompt: string,
  options?: {
    width?: number;
    height?: number;
    negative_prompt?: string;
    num_inference_steps?: number;
    guidance_scale?: number;
    isPremium?: boolean; // If true, no time limit on polling
  }
): Promise<string> {
  if (!KEY) throw new Error('[Tokenmix] No API key set');

    try {
      const response = await axios.post(
        IMAGE_BASE,
        {
          model: IMAGE_MODEL,
          prompt,
          n: 1,
          size: `${options?.width || 768}x${options?.height || 1024}`,
          negative_prompt: options?.negative_prompt || '',
          num_inference_steps: options?.num_inference_steps || 28,
          guidance_scale: options?.guidance_scale || 7.5,
        },
        {
          headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
          timeout: options?.isPremium ? 120000 : 30000, // Longer timeout for premium
        }
      );

    const data = response.data;
    console.log(`[Tokenmix] Image gen response status: ${response.status}, model: ${IMAGE_MODEL}`);
    
    // OpenAI-compatible format: data[0].url
    if (data.data && Array.isArray(data.data) && data.data[0]?.url) {
      return data.data[0].url;
    }
    // Direct URL
    if (data.url) return data.url;
    if (data.image_url) return data.image_url;
    if (data.output?.url) return data.output.url;
    if (Array.isArray(data.output) && data.output[0]) return data.output[0];

    // Async task — poll for result (no max retries for premium)
    if (data.id) {
      return pollTokenmixResult(data.id, KEY, options?.isPremium ? -1 : 30);
    }

    console.warn('[Tokenmix] Unexpected response format:', JSON.stringify(data).substring(0, 500));
    throw new Error('[Tokenmix] No image URL in response');
  } catch (err: any) {
    // Log the actual error for debugging
    if (err.response) {
      console.error(`[Tokenmix] API error ${err.response.status}:`, err.response.data?.message || JSON.stringify(err.response.data).substring(0, 300));
    } else {
      console.error('[Tokenmix] Network/request error:', err.message);
    }
    throw err; // Re-throw so callers can fall back to SVG
  }
}

/**
 * Step 2: Refine image with Flux-1-Kontext-Pro for consistency.
 * Takes a reference image and a prompt, blends them.
 */
export async function callTokenmixKontextRefine(
  prompt: string,
  referenceImageUrl: string,
  options?: {
    strength?: number;
    width?: number;
    height?: number;
    num_inference_steps?: number;
    guidance_scale?: number;
    isPremium?: boolean;
  }
): Promise<string | null> {
  if (!KEY) throw new Error('[Tokenmix] No API key set');

  try {
    const response = await axios.post(
      IMAGE_BASE,
      {
        model: KONTEXT_MODEL,
        image: referenceImageUrl,
        prompt,
        strength: options?.strength ?? 0.65,
        width: options?.width || 768,
        height: options?.height || 1024,
        num_inference_steps: options?.num_inference_steps || 28,
        guidance_scale: options?.guidance_scale || 7.5,
      },
      {
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        timeout: options?.isPremium ? 120000 : 60000,
      }
    );

    const data = response.data;
    if (data.url) return data.url;
    if (data.image_url) return data.image_url;
    if (data.output?.url) return data.output.url;
    if (Array.isArray(data.output) && data.output[0]) return data.output[0];
    const isPremium = options?.isPremium || false;
    if (data.id) return pollTokenmixResult(data.id, KEY, isPremium ? -1 : 30);
    return null;
  } catch {
    return null; // Refinement is optional — return null to use base image
  }
}

/**
 * Full image generation pipeline: Base → Kontext refine.
 * Falls back gracefully at each step.
 */
export async function callTokenmixFullImage(
  prompt: string,
  options?: {
    width?: number;
    height?: number;
    negative_prompt?: string;
    num_inference_steps?: number;
    guidance_scale?: number;
    originalImageUrl?: string;  // For location consistency (cell canonical image)
    characterImageUrl?: string; // For character consistency
    previousPanelImage?: string; // Fallback reference
    isPremium?: boolean; // If true, no time limit on polling
  }
): Promise<{ imageUrl: string; isConsistent: boolean }> {
  // Step 1: Generate base image with Flux-2-Pro
  const baseImageUrl = await callTokenmixBaseImage(prompt, options);

  let imageUrl = baseImageUrl;
  let isConsistent = false;

  // Step 2: Refine with Kontext-Pro if we have references
  const locationRef = options?.originalImageUrl;
  const characterRef = options?.characterImageUrl || options?.previousPanelImage;
  const refinementTarget = locationRef || characterRef;

  if (refinementTarget) {
    const refinementType = locationRef ? 'location' : 'character';
    const kontextPrompt = locationRef
      ? `${prompt}, same landscape as reference image, same angle, same composition, preserve all background elements exactly, identical environment, same lighting, same time of day`
      : `${prompt}, same character as reference image, same face, same outfit details, same ink brush texture, consistent character design`;

    const refined = await callTokenmixKontextRefine(kontextPrompt, refinementTarget, {
      strength: locationRef ? 0.85 : 0.65,
      ...options,
    });

    if (refined) {
      imageUrl = refined;
      isConsistent = true;
    }
  }

  return { imageUrl, isConsistent };
}

/**
 * Poll an async tokenmix task for the result URL.
 * 
 * If maxRetries is -1 (premium tier), polls INDEFINITELY until the image 
 * is generated. The user will see a loading indicator.
 */
async function pollTokenmixResult(taskId: string, apiKey: string, maxRetries = 30): Promise<string> {
  const result = await pollTask(taskId, {
    baseUrl: BASE,
    apiKey,
    maxRetries: maxRetries === -1 ? Number.MAX_SAFE_INTEGER : maxRetries,
    timeoutMs: maxRetries === -1 ? 300_000 : 120_000,
    initialDelayMs: 3000,
    exponentialBackoff: true,
  });
  if (result.url) return result.url;
  throw new Error('[Tokenmix] Image generation timed out');
}

/**
 * Simple single-call image generation for cases where consistency isn't needed.
 * Falls back to callTokenmixBaseImage.
 */
export async function callTokenmixImage(
  prompt: string,
  options?: { width?: number; height?: number; isPremium?: boolean }
): Promise<{ imageUrl: string; thumbnailUrl: string }> {
  const imageUrl = await callTokenmixBaseImage(prompt, { ...options });
  return { imageUrl, thumbnailUrl: imageUrl };
}