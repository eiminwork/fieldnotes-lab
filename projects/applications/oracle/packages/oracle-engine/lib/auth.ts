/**
 * Authentication utilities for The Oracle Engine.
 * Provides JWT token generation/verification and password hashing.
 */

import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.SESSION_SECRET || 'oracle-dev-secret-change-in-production';

export function generateSessionToken(playerId: string, characterId?: string): string {
  return jwt.sign(
    { playerId, characterId: characterId || null, iat: Math.floor(Date.now() / 1000) },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

export function verifySessionToken(token: string): { playerId: string; characterId: string | null } | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    return { playerId: payload.playerId, characterId: payload.characterId || null };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<{ playerId: string; characterId: string | null } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('oracle_token')?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

export function generateCsrfToken(): string {
  const crypto = require('crypto');
  return crypto.randomBytes(32).toString('hex');
}

export function verifyCsrfToken(token: string, sessionToken: string): boolean {
  const crypto = require('crypto');
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(sessionToken).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export function createSessionCookie(token: string): string {
  return `oracle_token=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 60 * 60}`;
}

export function clearSessionCookie(): string {
  return 'oracle_token=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0';
}

export async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hash);
}