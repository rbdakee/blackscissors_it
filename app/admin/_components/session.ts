import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE, verifySession, type SessionPayload } from '@/lib/auth';

// ─────────────────────────────────────────────────────────────────────────────
// Difesa in profondità: oltre al middleware, ogni pagina/azione admin ri-verifica
// la sessione lato server. Usare requireSession() nelle pagine (redirect al login
// se assente) e assertSession() nelle server action (throw se assente).
// ─────────────────────────────────────────────────────────────────────────────

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

/** Per le pagine: redirect a /admin/login se non autenticato. */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  return session;
}

/** Per le server action / mutazioni: lancia se non autenticato. */
export async function assertSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new Error('unauthorized');
  return session;
}
