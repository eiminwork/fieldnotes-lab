/**
 * Middleware for rate limiting and security headers.
 *
 * Applies rate limiting based on path patterns and injects
 * security headers into all responses.
 */

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { strictLimiter, authLimiter, creationLimiter, apiLimiter } from '@/lib/rate-limiter';

/**
 * Get a rate-limit key from the request.
 * Prefers playerId from Authorization header or query param,
 * falls back to IP address.
 */
function getKey(req: NextRequest): string {
  // Try to extract player ID from common sources
  const authHeader = req.headers.get('authorization') || '';
  const playerId = req.nextUrl.searchParams.get('playerId') || '';
  const cellId = req.nextUrl.searchParams.get('cellId') || '';

  if (playerId) return `player:${playerId}`;
  if (cellId) return `cell:${cellId}`;

  // Use IP with a hash prefix
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';
  return `ip:${ip}`;
}

/**
 * Determine which rate limiter to use based on the request path.
 */
function getLimiterForPath(pathname: string) {
  if (pathname.startsWith('/api/story/action')) return strictLimiter;
  if (pathname.startsWith('/api/character/create')) return creationLimiter;
  if (pathname.startsWith('/api/auth/login') || pathname.startsWith('/api/auth/register')) return authLimiter;
  if (pathname.startsWith('/api/')) return apiLimiter;
  return null; // No rate limiting for non-API routes
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ===================================================================
  // 1. Rate limiting for API routes
  // ===================================================================
  const limiter = getLimiterForPath(pathname);
  if (limiter) {
    const key = getKey(request);
    const result = limiter.check(key);
    if (!result.allowed) {
      return NextResponse.json(
        {
          error: 'RATE_LIMITED',
          message: limiter.check(key).allowed
            ? ''
            : 'You are moving too fast. The Oracle breathes slowly.',
          retryAfter: result.retryAfter,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(result.retryAfter),
            'X-RateLimit-Limit': '10',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil((Date.now() + 60_000) / 1000)),
          },
        }
      );
    }
  }

  // ===================================================================
  // 3. Security headers
  // ===================================================================
  const response = NextResponse.next();

  const scriptSrc = process.env.NODE_ENV === 'production'
    ? "'self' 'unsafe-inline'"
    : "'self' 'unsafe-eval' 'unsafe-inline'";
  const cspDirectives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https: http:",
    "font-src 'self' data:",
    "connect-src 'self' https: wss:",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
  ].join('; ');

  response.headers.set('Content-Security-Policy', cspDirectives);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set(
    'Strict-Transport-Security',
    'max-age=63072000; includeSubDomains; preload'
  );

  return response;
}

export const config = {
  matcher: [
    // Apply to all API routes
    '/api/:path*',
  ],
};