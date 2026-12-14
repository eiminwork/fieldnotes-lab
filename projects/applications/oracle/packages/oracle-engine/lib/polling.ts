/**
 * Shared polling utility for async task completion.
 * Extracted from lib/tokenmix.ts and app/api/cell/generate/route.ts
 * to eliminate duplication.
 */

export interface PollConfig {
  baseUrl: string;
  apiKey: string;
  maxRetries?: number;
  timeoutMs?: number;
  initialDelayMs?: number;
  /** Use exponential backoff instead of fixed interval */
  exponentialBackoff?: boolean;
}

export interface PollResult {
  url: string | null;
  attempts: number;
  timedOut: boolean;
}

/**
 * Poll an async task for the result URL.
 * 
 * @param taskId - The task ID to poll
 * @param config - Polling configuration
 * @param extractUrl - Custom function to extract URL from response JSON
 * @returns The result URL or null if timed out
 */
export async function pollTask(
  taskId: string,
  config: PollConfig,
  extractUrl?: (json: any) => string | null | undefined,
): Promise<PollResult> {
  const {
    baseUrl,
    apiKey,
    maxRetries = 30,
    timeoutMs = 120_000,
    initialDelayMs = 2000,
    exponentialBackoff = false,
  } = config;

  const urlExtractor = extractUrl || defaultUrlExtractor;
  let attempts = 0;
  const startTime = Date.now();

  while (attempts < maxRetries) {
    attempts++;
    const delay = exponentialBackoff
      ? Math.min(initialDelayMs * Math.pow(1.5, attempts - 1), 15000)
      : initialDelayMs;

    if (Date.now() - startTime >= timeoutMs) {
      return { url: null, attempts, timedOut: true };
    }

    await new Promise((r) => setTimeout(r, delay));

    try {
      const res = await fetch(`${baseUrl}/image/status/${taskId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;

      const json = await res.json();
      if (json.status === 'completed' || json.status === 'succeeded') {
        const url = urlExtractor(json);
        if (url) return { url, attempts, timedOut: false };
      }
      if (json.status === 'failed') {
        return { url: null, attempts, timedOut: false };
      }
    } catch {
      // Network error — retry
    }
  }

  return { url: null, attempts, timedOut: true };
}

function defaultUrlExtractor(json: any): string | null | undefined {
  return json.url || json.image_url || json.output?.url || json.output?.[0];
}