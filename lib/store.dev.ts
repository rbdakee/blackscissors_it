import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { Store } from './store';
import type { Barber, Service, Review, Closure, Settings } from './types';

// Статические импорты — Next.js гарантированно бандлит их в lambda.
// Используются как fallback когда readFileSync не находит файл (Vercel:
// process.cwd() путь не трейсится, файлы не попадают в /var/task).
import barbersSeed from '../data/seed/barbers.json';
import servicesSeed from '../data/seed/services.json';
import reviewsSeed from '../data/seed/reviews.json';
import closuresSeed from '../data/seed/closures.json';
import settingsSeed from '../data/seed/settings.json';

// Dev-хранилище: читает/пишет data/seed/*.json. Используется без env Vercel KV.
const SEED_DIR = join(process.cwd(), 'data', 'seed');

function read<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(join(SEED_DIR, file), 'utf8')) as T;
  } catch {
    // Vercel-prod: fs.readFileSync падает → берём забандленный seed.
    return fallback;
  }
}
function write<T>(file: string, data: T): void {
  try {
    writeFileSync(join(SEED_DIR, file), JSON.stringify(data, null, 2) + '\n', 'utf8');
  } catch (err) {
    // Vercel filesystem read-only — без Vercel KV админка не сохранит.
    console.warn(`[store.dev] write ${file} skipped (read-only fs):`, err);
  }
}

export const devStore: Store = {
  getBarbers: async () => read('barbers.json', barbersSeed as unknown as Barber[]),
  saveBarbers: async (b) => write('barbers.json', b),
  getServices: async () => read('services.json', servicesSeed as unknown as Service[]),
  saveServices: async (s) => write('services.json', s),
  getReviews: async () => read('reviews.json', reviewsSeed as unknown as Review[]),
  saveReviews: async (r) => write('reviews.json', r),
  getClosures: async () => read('closures.json', closuresSeed as unknown as Closure[]),
  saveClosures: async (c) => write('closures.json', c),
  getSettings: async () => read('settings.json', settingsSeed as unknown as Settings),
  saveSettings: async (s) => write('settings.json', s),
};
