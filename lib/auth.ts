// ─────────────────────────────────────────────────────────────────────────────
// Admin auth (WP-I). Sessione JWT HS256 firmata con `jose` (Edge-compatibile).
// Credenziali dev di default quando le env non sono impostate (PLAN §7):
//   ADMIN_EMAIL    = admin@local
//   ADMIN_PASSWORD = blackscissors
//   SESSION_SECRET = dev-secret-change-me
// jose usa solo Web Crypto → sicuro sia nel runtime Edge (middleware) sia in Node.
// ─────────────────────────────────────────────────────────────────────────────

import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'bs_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 ore

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'blackscissors';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';

function secretKey(): Uint8Array {
  return new TextEncoder().encode(SESSION_SECRET);
}

export interface SessionPayload {
  sub: string; // email admin
}

/**
 * Verifica le credenziali di login.
 * Percorso dev: confronto in chiaro con ADMIN_PASSWORD.
 * TODO(prod): se ADMIN_PASSWORD_HASH è impostato, confrontare l'hash (richiede
 * una dipendenza tipo bcrypt → non aggiunta in dev per scelta del PLAN).
 */
export function checkCredentials(email: string, password: string): boolean {
  const e = (email || '').trim().toLowerCase();
  const okEmail = e === ADMIN_EMAIL.trim().toLowerCase();
  const okPassword = (password || '') === ADMIN_PASSWORD;
  return okEmail && okPassword;
}

/** Firma una sessione JWT HS256 { sub, exp } e ritorna la stringa del token. */
export async function createSession(email: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ sub: email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(email)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .sign(secretKey());
}

/** Verifica il token di sessione. Ritorna il payload o null se assente/invalido/scaduto. */
export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    return { sub: payload.sub };
  } catch {
    return null;
  }
}

/** Opzioni cookie condivise (httpOnly, lax, path=/). */
export function sessionCookieOptions(maxAgeSeconds = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    path: '/' as const,
    secure: process.env.NODE_ENV === 'production',
    maxAge: maxAgeSeconds,
  };
}

export const SESSION_TTL = SESSION_TTL_SECONDS;
