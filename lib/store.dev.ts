import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { Store } from './store';
import type { Barber, Service, Review, Closure, Settings } from './types';

// Dev-хранилище: читает/пишет data/seed/*.json. Используется без env Vercel KV.
const SEED_DIR = join(process.cwd(), 'data', 'seed');

function read<T>(file: string): T {
  return JSON.parse(readFileSync(join(SEED_DIR, file), 'utf8')) as T;
}
function write<T>(file: string, data: T): void {
  writeFileSync(join(SEED_DIR, file), JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export const devStore: Store = {
  getBarbers: async () => read<Barber[]>('barbers.json'),
  saveBarbers: async (b) => write('barbers.json', b),
  getServices: async () => read<Service[]>('services.json'),
  saveServices: async (s) => write('services.json', s),
  getReviews: async () => read<Review[]>('reviews.json'),
  saveReviews: async (r) => write('reviews.json', r),
  getClosures: async () => read<Closure[]>('closures.json'),
  saveClosures: async (c) => write('closures.json', c),
  getSettings: async () => read<Settings>('settings.json'),
  saveSettings: async (s) => write('settings.json', s),
};
