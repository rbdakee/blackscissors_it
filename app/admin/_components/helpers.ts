// Helper condivisi per le server action CRUD admin (lato server, no 'use client').
import { revalidatePath } from 'next/cache';

/**
 * Rigenera la landing pubblica dopo una modifica del contenuto.
 * La landing è una pagina dinamica `/[locale]` (SSG via generateStaticParams):
 * va invalidata col pattern del segmento dinamico, non con '/'.
 * Aggiungiamo anche '/', 'layout' per coprire eventuali pagine sotto il root.
 */
export function revalidatePublicSite(): void {
  revalidatePath('/[locale]', 'page');
  revalidatePath('/', 'layout');
}

/** Slug da stringa: minuscole, accenti rimossi, spazi→trattini. */
export function slugify(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Genera un id unico rispetto a una lista di id esistenti, partendo dallo slug. */
export function uniqueId(base: string, existing: string[]): string {
  const seed = slugify(base) || 'item';
  if (!existing.includes(seed)) return seed;
  let n = 2;
  while (existing.includes(`${seed}-${n}`)) n++;
  return `${seed}-${n}`;
}

/** Prossimo sortOrder = max+1. */
export function nextSortOrder(items: { sortOrder: number }[]): number {
  return items.reduce((m, i) => Math.max(m, i.sortOrder || 0), 0) + 1;
}

/** Estrae stringa pulita da FormData. */
export function str(fd: FormData, key: string, fallback = ''): string {
  const v = fd.get(key);
  return typeof v === 'string' ? v.trim() : fallback;
}

/** Estrae numero da FormData. */
export function num(fd: FormData, key: string, fallback = 0): number {
  const v = fd.get(key);
  if (typeof v !== 'string' || v.trim() === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Checkbox → boolean ('on' / 'true' / '1'). */
export function bool(fd: FormData, key: string): boolean {
  const v = fd.get(key);
  return v === 'on' || v === 'true' || v === '1';
}

/** Tutti i valori di un campo multiplo (es. checkbox group). */
export function strList(fd: FormData, key: string): string[] {
  return fd.getAll(key).filter((v): v is string => typeof v === 'string' && v.trim() !== '');
}

export const WEEKDAY_LABELS_IT = [
  'Domenica',
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
];

/** Ordine di visualizzazione settimana (Lun→Dom). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** E-mail del service account da condividere coi calendari (dev: placeholder). */
export function serviceAccountEmail(): string {
  return (
    process.env.GOOGLE_SA_CLIENT_EMAIL ||
    'booking@blackscissors-dev.iam.gserviceaccount.com'
  );
}
