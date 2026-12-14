/**
 * Rate limiter with Upstash Redis backend and in-memory fallback.
 *
 * Uses Upstash Redis (REST API) when UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are set, otherwise falls back to
 * in-memory Map store. This ensures rate limiting works across
 * Vercel serverless instances when Redis is configured.
 */

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  message: string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// In-memory fallback store
const stores = new Map<string, Map<string, RateLimitEntry>>();

try {
  if (typeof setInterval !== 'undefined') {
    const intervalId = setInterval(() => {
      const now = Date.now();
      for (const [, store] of stores) {
        for (const [key, entry] of store) {
          if (entry.resetAt <= now) {
            store.delete(key);
          }
        }
      }
    }, 60_000);
    if (typeof intervalId === 'object' && 'unref' in intervalId) {
      (intervalId as any).unref();
    }
  }
} catch {
  // Edge Runtime
}

function getUpstashRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

async function upstashCheck(key: string, windowMs: number, maxRequests: number): Promise<{ allowed: boolean; retryAfter: number }> {
  const redis = getUpstashRedis();
  if (!redis) return { allowed: true, retryAfter: 0 };

  const now = Date.now();
  const windowKey = `rl:${windowMs}:${maxRequests}:${key}`;
  const resetAt = now + windowMs;

  try {
    const res = await fetch(`${redis.url}/lpush/${windowKey}/${now}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
    });
    if (!res.ok) return { allowed: true, retryAfter: 0 };

    // Trim entries outside the window
    await fetch(`${redis.url}/ltrim/${windowKey}/0/99`, {
      headers: { Authorization: `Bearer ${redis.token}` },
    });

    // Get count
    const countRes = await fetch(`${redis.url}/llen/${windowKey}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
    });
    const countText = await countRes.text();
    const count = parseInt(countText, 10) || 0;

    if (count > maxRequests) {
      return { allowed: false, retryAfter: Math.ceil(windowMs / 1000) };
    }

    // Set expiry on the key
    await fetch(`${redis.url}/expire/${windowKey}/${Math.ceil(windowMs / 1000)}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
    });

    return { allowed: true, retryAfter: 0 };
  } catch {
    return { allowed: true, retryAfter: 0 };
  }
}

export function createRateLimiter(config: RateLimitConfig) {
  const storeId = `rl:${config.windowMs}:${config.maxRequests}`;
  if (!stores.has(storeId)) {
    stores.set(storeId, new Map());
  }
  const store = stores.get(storeId)!;

  function check(key: string): { allowed: boolean; retryAfter: number } {
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + config.windowMs });
      return { allowed: true, retryAfter: 0 };
    }

    if (entry.count >= config.maxRequests) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      return { allowed: false, retryAfter };
    }

    entry.count++;
    return { allowed: true, retryAfter: 0 };
  }

  function reset(key: string): void {
    store.delete(key);
  }

  async function checkAsync(key: string): Promise<{ allowed: boolean; retryAfter: number }> {
    const redis = getUpstashRedis();
    if (redis) {
      return upstashCheck(key, config.windowMs, config.maxRequests);
    }
    return check(key);
  }

  function middleware(
    request: Request,
    keyFn: (req: Request) => string
  ): Response | null {
    const key = keyFn(request);
    const result = check(key);
    if (!result.allowed) {
      const { NextResponse } = require('next/server') as typeof import('next/server');
      return NextResponse.json(
        { error: 'RATE_LIMITED', message: config.message, retryAfter: result.retryAfter },
        {
          status: 429,
          headers: {
            'Retry-After': String(result.retryAfter),
            'X-RateLimit-Limit': String(config.maxRequests),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil((Date.now() + config.windowMs) / 1000)),
          },
        }
      );
    }
    return null;
  }

  return { check, checkAsync, reset, middleware };
}

// Predefined rate limiters for different endpoint categories
export const strictLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
  message: "You are acting too quickly. The Oracle needs time to weave each panel.",
});

export const authLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 5,
  message: "Too many login attempts. Please wait before trying again.",
});

export const creationLimiter = createRateLimiter({
  windowMs: 3600_000,
  maxRequests: 5,
  message: "You have created enough characters for now. The Oracle needs rest.",
});

export const apiLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  message: "Please slow down your requests.",
});

export default createRateLimiter;