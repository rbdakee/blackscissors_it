import { kv } from '@vercel/kv';
import type { Store } from './store';
import type { Barber, Service, Review, Closure, Settings } from './types';

// Static seed imports — bundled at build time; safe on read-only Vercel filesystem.
import barbersSeed from '../data/seed/barbers.json';
import servicesSeed from '../data/seed/services.json';
import reviewsSeed from '../data/seed/reviews.json';
import closuresSeed from '../data/seed/closures.json';
import settingsSeed from '../data/seed/settings.json';

// Namespaced Redis keys.
// v2 namespace — после деплоя с реальным Google calendar ID для Marco. Старые
// 'bs:*' ключи в KV содержали seed с 'dev-marco' (фейковый календарь), что
// валило freebusy. Бамп namespace заставляет KV пересоздать значения из
// свежего bundled JSON.
const KEYS = {
  barbers: 'bs:v2:barbers',
  services: 'bs:v2:services',
  reviews: 'bs:v2:reviews',
  closures: 'bs:v2:closures',
  settings: 'bs:v2:settings',
} as const;

/**
 * Fetch a value from KV; if absent, persist the seed and return it.
 * This ensures a fresh KV store is self-initialising on first read.
 *
 * Resilience: если KV сам отваливается (auth/network/quotа) — отдаём bundled
 * seed чтобы публичные страницы не падали с server-side exception. Админка
 * в этом случае не сможет сохранять (saveXxx тоже бросит), но read-only сайт
 * продолжит работать.
 */
async function getOrSeed<T>(key: string, seed: T): Promise<T> {
  try {
    const cached = await kv.get<T>(key);
    if (cached !== null && cached !== undefined) return cached;
    await kv.set(key, seed);
    return seed;
  } catch (err) {
    console.error(`[kv] getOrSeed(${key}) failed, returning bundled seed:`, err);
    return seed;
  }
}

export const kvStore: Store = {
  // ── Barbers ────────────────────────────────────────────────────────────────
  getBarbers: () =>
    getOrSeed<Barber[]>(KEYS.barbers, barbersSeed as Barber[]),

  saveBarbers: async (b: Barber[]) => {
    await kv.set(KEYS.barbers, b);
  },

  // ── Services ───────────────────────────────────────────────────────────────
  getServices: () =>
    getOrSeed<Service[]>(KEYS.services, servicesSeed as Service[]),

  saveServices: async (s: Service[]) => {
    await kv.set(KEYS.services, s);
  },

  // ── Reviews ────────────────────────────────────────────────────────────────
  getReviews: () =>
    getOrSeed<Review[]>(KEYS.reviews, reviewsSeed as Review[]),

  saveReviews: async (r: Review[]) => {
    await kv.set(KEYS.reviews, r);
  },

  // ── Closures ───────────────────────────────────────────────────────────────
  getClosures: () =>
    getOrSeed<Closure[]>(KEYS.closures, closuresSeed as Closure[]),

  saveClosures: async (c: Closure[]) => {
    await kv.set(KEYS.closures, c);
  },

  // ── Settings ───────────────────────────────────────────────────────────────
  getSettings: () =>
    getOrSeed<Settings>(KEYS.settings, settingsSeed as Settings),

  saveSettings: async (s: Settings) => {
    await kv.set(KEYS.settings, s);
  },
};
