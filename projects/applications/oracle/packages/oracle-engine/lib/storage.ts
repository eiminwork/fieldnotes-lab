/**
 * Supabase Storage helpers for persisted visual anchors.
 */
import { createSupabaseServerClient } from './supabase';
import { hasTokenmixKey } from './tokenmix';

export const ANCHOR_BUCKET = 'character-anchors';

/**
 * Persist a remote image to Supabase Storage and return its public URL.
 * Downloads the bytes server-side so the anchor is durable (Tokenmix image
 * URLs may be temporary). For SVG data URLs, stores them as-is.
 * Returns null on any failure — callers fall back to the SVG anchor.
 */
export async function persistRemoteImageToStorage(
  remoteUrl: string,
  objectPath: string,
  contentType = 'image/png'
): Promise<string | null> {
  try {
    // SVG data URLs are stored directly (they're deterministic; the SVG
    // composer regenerates them, but storing avoids re-encoding).
    if (remoteUrl.startsWith('data:image/svg+xml')) {
      return uploadBytes(objectPath, Buffer.from(remoteUrl, 'utf-8'), 'image/svg+xml');
    }

    // Download remote image bytes (Flux/Tokenmix URL).
    const res = await fetch(remoteUrl, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = res.headers.get('content-type') || contentType;
    return uploadBytes(objectPath, buf, ct);
  } catch {
    return null;
  }
}

/** Upload raw bytes to the character-anchors bucket, return public URL. */
async function uploadBytes(objectPath: string, body: Buffer, contentType: string): Promise<string | null> {
  try {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.storage
      .from(ANCHOR_BUCKET)
      .upload(objectPath, body, { contentType, upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from(ANCHOR_BUCKET).getPublicUrl(objectPath);
    return data?.publicUrl || null;
  } catch {
    return null;
  }
}

export function canPersistAnchor(): boolean {
  return hasTokenmixKey();
}
