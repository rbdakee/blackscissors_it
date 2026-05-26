import 'server-only';
import { cookies } from 'next/headers';
import {
  ADMIN_LANG_COOKIE,
  DEFAULT_ADMIN_LOCALE,
  getAdminDict,
  isAdminLocale,
  type AdminLocale,
} from './dict';

// ─────────────────────────────────────────────────────────────────────────────
// Lettura della lingua del pannello (cookie `bs_admin_lang`) lato server.
// Default 'it' quando il cookie manca o è invalido → nessuna regressione per IT.
// Reading the cookie makes admin routes dynamic — that's fine, they already are.
// ─────────────────────────────────────────────────────────────────────────────

export async function getAdminLocale(): Promise<AdminLocale> {
  const store = await cookies();
  const value = store.get(ADMIN_LANG_COOKIE)?.value;
  return isAdminLocale(value) ? value : DEFAULT_ADMIN_LOCALE;
}

/** Comodità: risolve locale + dizionario in un colpo solo per i server component. */
export async function getAdminT() {
  const locale = await getAdminLocale();
  return { locale, t: getAdminDict(locale) };
}
