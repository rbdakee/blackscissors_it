// Self-contained helpers for the manage page (WP-H). Intentionally NOT importing
// from components/booking/** so this page stays decoupled. Mirrors the parity logic
// (Rome-local formatting, day-strip cells) with its own small implementations.

import type { Booking, Service, Barber } from '@/lib/types';

// Settings fields projected by the server component (page.tsx) into the client.
export interface ManageSettings {
  timezone: string;
  maxAdvanceDays: number;
  openingHours: { weekday: number; start: string; end: string; closed: boolean }[];
  phone: string;
  address: string;
}

// FROZEN manage API GET shape — we only read it.
export interface ManageData {
  booking: Booking;
  service: Service | null;
  barber: Barber | null;
  canModify: boolean;
}

// FROZEN availability API shape — we only read it.
export interface AvailabilitySlot {
  start: string; // ISO
  barberIds: string[];
}
export interface AvailabilityResponse {
  date: string;
  durationMin: number;
  slots: AvailabilitySlot[];
}

/** Local YYYY-MM-DD (no UTC shift) so the day-strip matches the visitor's local day. */
export function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface DayCell {
  iso: string; // YYYY-MM-DD (local date) — passed to /api/availability
  dow: number; // 0=Mon … 6=Sun (for the localized short label arrays)
  dnum: number; // day-of-month number
  monthIdx: number; // 0..11
  closed: boolean;
}

/**
 * Builds upcoming day cells up to min(maxAdvanceDays, cap) days from today.
 * A weekday is closed when openingHours has no open interval for it
 * (weekday = JS getDay, 0=Sun..6=Sat).
 */
export function buildDays(settings: ManageSettings, cap = 21): DayCell[] {
  const total = Math.min(settings.maxAdvanceDays || cap, cap);
  // weekday -> closed? (any open interval makes the day open)
  const closedByWeekday = new Map<number, boolean>();
  for (const oh of settings.openingHours ?? []) {
    if (!oh.closed) closedByWeekday.set(oh.weekday, false);
    else if (!closedByWeekday.has(oh.weekday)) closedByWeekday.set(oh.weekday, true);
  }

  const out: DayCell[] = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  for (let i = 0; i < total; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const jsWeekday = d.getDay(); // 0=Sun..6=Sat
    const dow = (jsWeekday + 6) % 7; // 0=Mon..6=Sun
    const explicitlyClosed = closedByWeekday.get(jsWeekday);
    const closed = explicitlyClosed === undefined ? false : explicitlyClosed === true;
    out.push({ iso: toLocalISODate(d), dow, dnum: d.getDate(), monthIdx: d.getMonth(), closed });
  }
  return out;
}

/** HH:MM in the salon timezone, from an ISO start. */
export function formatTime(iso: string, timezone: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone || 'Europe/Rome',
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}

/** Long localized date+time in the salon timezone — e.g. "Mar 26 mag 2026 · 14:00". */
export function formatDateTimeLong(
  iso: string,
  timezone: string,
  locale: string,
  dow: string[],
  mon: string[],
): string {
  const tz = timezone || 'Europe/Rome';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(iso));
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    // weekday in en-US short -> index for our localized arrays (Mon=0..Sun=6)
    const wkMap: Record<string, number> = {
      Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6,
    };
    const dowIdx = wkMap[get('weekday')] ?? 0;
    const dnum = get('day');
    const monthIdx = Math.max(0, Number(get('month')) - 1);
    const year = get('year');
    const time = `${get('hour')}:${get('minute')}`;
    return `${dow[dowIdx]} ${dnum} ${mon[monthIdx]} ${year} · ${time}`;
  } catch {
    return formatTime(iso, tz, locale);
  }
}

/** durationMin → "3 h" when a whole number of hours, otherwise "35 min" (site parity). */
export function formatDuration(
  min: number,
  t: (key: string, values?: Record<string, string | number>) => string,
): string {
  return min % 60 === 0
    ? t('durationHour', { h: min / 60 })
    : t('durationMin', { min });
}

export function localizedServiceName(service: Service | null, locale: string): string {
  if (!service) return '—';
  return locale === 'en' ? service.nameEn : service.nameIt;
}
