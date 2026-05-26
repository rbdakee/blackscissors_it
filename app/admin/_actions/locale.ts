'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { ADMIN_LANG_COOKIE, isAdminLocale, type AdminLocale } from '../_i18n/dict';

// Imposta la lingua del pannello (cookie `bs_admin_lang`) e ri-renderizza tutto
// l'albero /admin così le pagine server-rendered cambiano lingua.
export async function setAdminLocale(locale: AdminLocale): Promise<void> {
  const value: AdminLocale = isAdminLocale(locale) ? locale : 'it';
  const store = await cookies();
  store.set(ADMIN_LANG_COOKIE, value, {
    path: '/',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365, // 1 anno
  });
  revalidatePath('/admin', 'layout');
}
