import type { Store } from './store';

// Скелет KV-хранилища (Vercel KV / Upstash). Реализуется в деплой-фазе.
// Чтобы не тянуть @vercel/kv в dev, реальная реализация добавляется позже.
function notImplemented(): never {
  throw new Error(
    'KV store not implemented yet. Configure @vercel/kv and implement lib/store.kv.ts, ' +
      'or unset KV_REST_API_URL to use the dev JSON store.'
  );
}

export const kvStore: Store = {
  getBarbers: notImplemented,
  saveBarbers: notImplemented,
  getServices: notImplemented,
  saveServices: notImplemented,
  getReviews: notImplemented,
  saveReviews: notImplemented,
  getClosures: notImplemented,
  saveClosures: notImplemented,
  getSettings: notImplemented,
  saveSettings: notImplemented,
};
