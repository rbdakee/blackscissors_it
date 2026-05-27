// ─────────────────────────────────────────────────────────────────────────────
// Admin auth (WP-I). Session JWT HS256 signed with `jose` (Edge-compatible).
// Dev defaults when env vars are not set (PLAN §7):
//   ADMIN_EMAIL           = admin@local
//   ADMIN_PASSWORD        = blackscissors      (plaintext fallback, dev only)
//   ADMIN_PASSWORD_HASH   = (not set in dev)   set in prod via scripts/hash-password.mjs
//   SESSION_SECRET        = dev-secret-change-me
// jose uses only Web Crypto → safe in both Edge runtime (middleware) and Node.
// ─────────────────────────────────────────────────────────────────────────────

import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'bs_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'blackscissors';
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || '';

// secretKey() reads SESSION_SECRET at call-time (not module load) so that the
// production guard throws only during request handling, not during `next build`.
function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET || 'dev-secret-change-me';
  if (
    process.env.NODE_ENV === 'production' &&
    (!secret || secret === 'dev-secret-change-me')
  ) {
    throw new Error(
      '[auth] SESSION_SECRET is not set or still uses the dev default. ' +
        'Set SESSION_SECRET to a strong random string in your production environment.'
    );
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string; // admin email
}

// ─── PBKDF2 hash format ───────────────────────────────────────────────────────
// "pbkdf2$<iterations>$<saltBase64url>$<hashBase64url>"
// SHA-256, 150 000 iterations, 16-byte salt, 32-byte derived key.
// Uses Web Crypto (crypto.subtle) — Edge-safe, no npm deps.

const PBKDF2_ALGO = 'SHA-256';
const PBKDF2_ITERATIONS = 150_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_HASH_BYTES = 32;

/** Encode Uint8Array → base64url (no padding). */
function toBase64url(bytes: Uint8Array): string {
  // btoa is available in both Node 18+ and Edge runtimes.
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decode base64url → Uint8Array. */
function fromBase64url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Constant-time comparison of two same-length Uint8Arrays.
 * Returns true only when both arrays have identical content.
 * XOR-accumulates differences so every byte is always inspected.
 */
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

/**
 * Constant-time string comparison via UTF-8 encoding.
 * Pads/truncates to equal lengths before comparing to avoid length leakage.
 */
function constantTimeStringEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  // Allocate fixed-length buffers of the longer size so timing is equal.
  const len = Math.max(aBytes.length, bBytes.length);
  const aPad = new Uint8Array(len);
  const bPad = new Uint8Array(len);
  aPad.set(aBytes);
  bPad.set(bBytes);
  // Also compare lengths to catch mismatches even if padded bytes happen to match.
  return constantTimeEqual(aPad, bPad) && aBytes.length === bBytes.length;
}

/**
 * Derive a PBKDF2 key from a password string with the given salt and iteration count.
 * Returns the raw 32-byte derived key as Uint8Array.
 */
async function pbkdf2Derive(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: PBKDF2_ALGO,
      // Cast to BufferSource: TS 5.7 widens Uint8Array to Uint8Array<ArrayBufferLike>,
      // which isn't directly assignable to Web Crypto's BufferSource. Type-only cast,
      // no runtime change.
      salt: salt as BufferSource,
      iterations,
    },
    keyMaterial,
    PBKDF2_HASH_BYTES * 8
  );
  return new Uint8Array(bits);
}

/**
 * Hash a password with a fresh random salt. Returns the self-describing
 * "pbkdf2$<iterations>$<saltBase64url>$<hashBase64url>" string.
 * Call from scripts/hash-password.mjs (not needed at login time).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(PBKDF2_SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await pbkdf2Derive(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64url(salt)}$${toBase64url(derived)}`;
}

/**
 * Verify a submitted password against a stored "pbkdf2$..." hash string.
 * Uses constant-time byte comparison.
 */
async function verifyPbkdf2Hash(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 1) return false;
  const salt = fromBase64url(parts[2]);
  const storedDerived = fromBase64url(parts[3]);
  const derived = await pbkdf2Derive(password, salt, iterations);
  return constantTimeEqual(derived, storedDerived);
}

// ─── checkCredentials ─────────────────────────────────────────────────────────

/**
 * Verify admin login credentials. Always async (PBKDF2 is async by nature).
 *
 * Hash path (prod): if ADMIN_PASSWORD_HASH is set, derive PBKDF2 and compare.
 * Plaintext path (dev): compare against ADMIN_PASSWORD with constant-time compare.
 * Email is always compared case-insensitively.
 */
export async function checkCredentials(email: string, password: string): Promise<boolean> {
  const submittedEmail = (email || '').trim().toLowerCase();
  const configuredEmail = ADMIN_EMAIL.trim().toLowerCase();

  // Email check — not constant-time (email is not secret; short-circuit on mismatch is OK).
  if (submittedEmail !== configuredEmail) return false;

  if (ADMIN_PASSWORD_HASH) {
    // Production hash path.
    return verifyPbkdf2Hash(password || '', ADMIN_PASSWORD_HASH);
  }

  // Dev plaintext fallback — guard against accidentally deploying dev credentials.
  if (process.env.NODE_ENV === 'production') {
    const pw = ADMIN_PASSWORD;
    if (!pw || pw === 'blackscissors') {
      throw new Error(
        '[auth] No ADMIN_PASSWORD_HASH is set in production. ' +
          'Run `node scripts/hash-password.mjs "<password>"` and set ADMIN_PASSWORD_HASH.'
      );
    }
  }

  return constantTimeStringEqual(password || '', ADMIN_PASSWORD);
}

// ─── Session JWT ──────────────────────────────────────────────────────────────

/** Sign a JWT HS256 session { sub, exp } and return the token string. */
export async function createSession(email: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({ sub: email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(email)
    .setIssuedAt(now)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .sign(secretKey());
}

/** Verify the session token. Returns payload or null if missing/invalid/expired. */
export async function verifySession(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub || typeof payload.sub !== 'string') return null;
    return { sub: payload.sub };
  } catch {
    return null;
  }
}

/** Shared cookie options (httpOnly, lax, path=/). */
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
