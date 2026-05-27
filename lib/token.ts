// ─────────────────────────────────────────────────────────────────────────────
// lib/token.ts — подписанный токен управления броней (docs/02 §5, docs/03 §7).
// HMAC (HS256) через `jose`. Полезная нагрузка: { eventId, calendarId, exp }.
// Без БД: вся информация для отмены/переноса зашита в токен + Google Calendar.
// Секрет — BOOKING_TOKEN_SECRET, в dev есть безопасный по-умолчанию фолбэк.
// ─────────────────────────────────────────────────────────────────────────────

import { SignJWT, jwtVerify, errors as joseErrors } from 'jose';

const DEV_BOOKING_SECRET = 'dev-booking-secret-change-me';
const ALG = 'HS256';

// secretKey() reads BOOKING_TOKEN_SECRET at call-time (not module load) so the
// production guard throws only during request handling, not during `next build`.
function secretKey(): Uint8Array {
  const secret = process.env.BOOKING_TOKEN_SECRET || DEV_BOOKING_SECRET;
  if (
    process.env.NODE_ENV === 'production' &&
    (!secret || secret === DEV_BOOKING_SECRET)
  ) {
    throw new Error(
      '[token] BOOKING_TOKEN_SECRET is not set or still uses the dev default. ' +
        'Set BOOKING_TOKEN_SECRET to a strong random string in your production environment.'
    );
  }
  return new TextEncoder().encode(secret);
}

export interface ManageTokenPayload {
  eventId: string;
  calendarId: string;
  /** epoch seconds — момент истечения токена (обычно время визита, см. docs/03 §7). */
  exp: number;
}

/**
 * Подписывает токен управления броней.
 * @param payload eventId + calendarId + exp (epoch seconds).
 */
export async function signManageToken(payload: ManageTokenPayload): Promise<string> {
  return new SignJWT({ eventId: payload.eventId, calendarId: payload.calendarId })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(payload.exp)
    .sign(secretKey());
}

export type VerifyResult =
  | { ok: true; payload: ManageTokenPayload }
  | { ok: false; reason: 'expired' | 'invalid' };

/**
 * Проверяет подпись и срок токена. Истёкший → reason:'expired',
 * любая другая ошибка (неверная подпись/формат) → reason:'invalid'.
 */
export async function verifyManageToken(token: string): Promise<VerifyResult> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: [ALG] });
    const eventId = payload.eventId;
    const calendarId = payload.calendarId;
    if (typeof eventId !== 'string' || typeof calendarId !== 'string') {
      return { ok: false, reason: 'invalid' };
    }
    return {
      ok: true,
      payload: { eventId, calendarId, exp: (payload.exp as number) ?? 0 },
    };
  } catch (err) {
    if (err instanceof joseErrors.JWTExpired) return { ok: false, reason: 'expired' };
    return { ok: false, reason: 'invalid' };
  }
}
