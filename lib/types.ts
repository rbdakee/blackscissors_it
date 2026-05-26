// ─────────────────────────────────────────────────────────────────────────────
// Общие типы (контракт §4.1 PLAN.md). ЗАМОРОЖЕНЫ — менять только через Фазу 0/2.
// ─────────────────────────────────────────────────────────────────────────────

export type Locale = 'it' | 'en';

export interface WorkingHour {
  weekday: number; // 0 = воскресенье … 6 = суббота (JS Date.getDay)
  start: string; // "09:00"
  end: string; // "19:00"
}

export interface Barber {
  id: string;
  name: string;
  slug: string;
  bioIt: string;
  bioEn: string;
  specializationIt: string;
  specializationEn: string;
  photoUrl: string;
  googleCalendarId: string;
  calendarConnected: boolean;
  workingHours: WorkingHour[]; // несколько интервалов в день = поддержка перерыва
  active: boolean;
  sortOrder: number;
}

export interface Service {
  id: string;
  slug: string;
  nameIt: string;
  nameEn: string;
  descIt: string;
  descEn: string;
  durationMin: number; // задаёт длину слота
  priceEur: number;
  priceFrom?: boolean; // true → цена "da €X" (от)
  category: 'uomo' | 'donna';
  active: boolean;
  sortOrder: number;
  barberIds: string[]; // [] = услугу делают все барберы
}

export interface Review {
  id: string;
  author: string;
  rating: number; // 1..5
  textIt: string;
  textEn: string;
  source: 'google' | 'manual';
  date: string; // ISO или "2026-03"
  avatarUrl?: string;
  published: boolean;
  sortOrder: number;
}

export interface Closure {
  id: string;
  barberId: string | null; // null = закрыт весь салон
  start: string; // ISO
  end: string; // ISO
  reason?: string;
}

export interface OpeningHour {
  weekday: number;
  start: string;
  end: string;
  closed: boolean;
}

export interface Contacts {
  phone: string;
  whatsapp: string;
  instagram: string;
  email: string;
  address: string;
  mapsUrl: string;
}

export interface Settings {
  leadTimeMin: number;
  slotStepMin: number;
  bufferMin: number;
  maxAdvanceDays: number;
  minCancelHours: number;
  timezone: string;
  contacts: Contacts;
  reviewsGoogleUrl: string;
  openingHours: OpeningHour[]; // витринные часы салона (для секции Location)
}

export interface Booking {
  id: string;
  barberId: string;
  serviceId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  comment?: string;
  startAt: string; // ISO
  endAt: string; // ISO
  status: 'confirmed' | 'cancelled';
  locale: Locale;
  googleEventId?: string;
}

export interface Slot {
  start: string; // ISO — доступное время старта
  barberIds: string[]; // кто свободен на этот слот (для режима "любой барбер")
}
