import type { Barber, Service, Review, Closure, Settings } from './types';
import { devStore } from './store.dev';
import { kvStore } from './store.kv';

// Контракт §4.2 PLAN.md. Реализации: store.dev (JSON-файлы) и store.kv (Vercel KV).
export interface Store {
  getBarbers(): Promise<Barber[]>;
  saveBarbers(b: Barber[]): Promise<void>;
  getServices(): Promise<Service[]>;
  saveServices(s: Service[]): Promise<void>;
  getReviews(): Promise<Review[]>;
  saveReviews(r: Review[]): Promise<void>;
  getClosures(): Promise<Closure[]>;
  saveClosures(c: Closure[]): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
}

/** KV, если заданы env Vercel KV, иначе dev-store на файлах data/seed/*.json. */
export function getStore(): Store {
  return process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN ? kvStore : devStore;
}
