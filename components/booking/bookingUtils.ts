'use client';

import { z } from 'zod';
import type { Service, Barber, Booking } from '@/lib/types';
import type { BookingSettings } from './BookingProvider';

export const ANY_BARBER = 'any';

// ─────────────────────────────────────────────────────────────────────────────
// КЛИЕНТСКАЯ zod-схема формы (СВОЯ — НЕ импортируем lib/validation.ts WP-G).
// ─────────────────────────────────────────────────────────────────────────────
export function makeBookingFormSchema(t: (k: string) => string) {
  return z.object({
    name: z.string().trim().min(1, { message: t('errName') }),
    email: z.string().trim().email({ message: t('errEmail') }),
    phone: z.string().trim().optional(),
    comment: z.string().trim().optional(),
    consent: z.literal(true, { message: t('errConsent') }),
    // honeypot: должен оставаться пустым
    company: z.string().max(0).optional().default(''),
  });
}

export type BookingFormValues = {
  name: string;
  email: string;
  phone?: string;
  comment?: string;
  consent: boolean;
  company?: string;
};

// ─────────────────────────────────────────────────────────────────────────────
// API типы (FROZEN контракт — мы их только читаем).
// ─────────────────────────────────────────────────────────────────────────────
export interface AvailabilitySlot {
  start: string; // ISO
  barberIds: string[];
}
export interface AvailabilityResponse {
  date: string;
  durationMin: number;
  slots: AvailabilitySlot[];
}
export interface CreateBookingResponse {
  booking: Booking;
  manageUrl: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Дата/время (тайзона салона, по умолчанию Europe/Rome).
// ─────────────────────────────────────────────────────────────────────────────

/** Локальный YYYY-MM-DD (без UTC-сдвига, чтобы день-стрип совпадал с местным днём). */
export function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface DayCell {
  iso: string; // YYYY-MM-DD (локальная дата)
  dow: number; // 0=Mon … 6=Sun (для подписи)
  jsWeekday: number; // 0=Sun … 6=Sat (JS getDay) — для сверки с openingHours
  dnum: number; // число месяца
  monthIdx: number; // 0..11
  closed: boolean;
  date: Date;
}

/**
 * Строит ближайшие дни на клиенте, до min(maxAdvanceDays, cap) дней.
 * Закрытые дни помечаются по settings.openingHours (closed=true или отсутствует час).
 */
export function buildDays(settings: BookingSettings, cap = 21): DayCell[] {
  const total = Math.min(settings.maxAdvanceDays || cap, cap);
  const closedByWeekday = new Map<number, boolean>();
  for (const oh of settings.openingHours ?? []) {
    // если хотя бы один интервал открыт — день открыт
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
    // closed если в openingHours нет открытого интервала для этого weekday
    const explicitlyClosed = closedByWeekday.get(jsWeekday);
    const closed =
      explicitlyClosed === undefined ? false : explicitlyClosed === true;
    out.push({
      iso: toLocalISODate(d),
      dow,
      jsWeekday,
      dnum: d.getDate(),
      monthIdx: d.getMonth(),
      closed,
      date: d,
    });
  }
  return out;
}

/** HH:MM в часовом поясе салона из ISO-старта слота. */
export function formatTime(iso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('it-IT', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone || 'Europe/Rome',
    }).format(new Date(iso));
  } catch {
    return iso.slice(11, 16);
  }
}

/** "Lun 26 Mag" — короткая локализованная дата для summary/done. */
export function formatDateShort(cell: DayCell, dow: string[], mon: string[]): string {
  return `${dow[cell.dow]} ${cell.dnum} ${mon[cell.monthIdx]}`;
}

/** "Lun 26 Mag 2026" — длинная для заголовка шага Ora. */
export function formatDateLong(cell: DayCell, dow: string[], mon: string[]): string {
  return `${dow[cell.dow]} ${cell.dnum} ${mon[cell.monthIdx]} ${cell.date.getFullYear()}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Локализованные геттеры из каталога.
// ─────────────────────────────────────────────────────────────────────────────
export function serviceName(s: Service, locale: string): string {
  return locale === 'en' ? s.nameEn : s.nameIt;
}
export function serviceDesc(s: Service, locale: string): string {
  return locale === 'en' ? s.descEn : s.descIt;
}
export function barberSpec(b: Barber, locale: string): string {
  return locale === 'en' ? b.specializationEn : b.specializationIt;
}

/** Барберы, которые могут делать услугу (пустой barberIds = все активные). */
export function barbersForService(
  service: Service | null,
  barbers: Barber[],
): Barber[] {
  const active = barbers.filter((b) => b.active).sort((a, b) => a.sortOrder - b.sortOrder);
  if (!service || service.barberIds.length === 0) return active;
  const allowed = new Set(service.barberIds);
  return active.filter((b) => allowed.has(b.id));
}

// ─────────────────────────────────────────────────────────────────────────────
// Маска телефона. Italian default: "+39 333 123 4567" (3-3-4).
// Если пользователь начал с "+" и кода ≠ 39 — оставляем его код, локальную часть
// также группируем по 3-3-4 (10 знаков max). Любой нечисловой ввод фильтруется.
// ─────────────────────────────────────────────────────────────────────────────
export function formatPhoneIt(raw: string): string {
  if (!raw) return '';
  const startsWithPlus = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '');
  if (!digits) return startsWithPlus ? '+' : '';

  let cc = '+39';
  let local = digits;
  if (startsWithPlus) {
    if (digits.startsWith('39')) {
      cc = '+39';
      local = digits.slice(2);
    } else {
      const ccLen = Math.min(3, digits.length);
      cc = '+' + digits.slice(0, ccLen);
      local = digits.slice(ccLen);
    }
  } else if (digits.startsWith('39') && digits.length > 10) {
    local = digits.slice(2);
  }

  local = local.slice(0, 10);
  const parts: string[] = [];
  if (local.length > 0) parts.push(local.slice(0, 3));
  if (local.length > 3) parts.push(local.slice(3, 6));
  if (local.length > 6) parts.push(local.slice(6, 10));

  return parts.length ? `${cc} ${parts.join(' ')}` : cc;
}

// ─────────────────────────────────────────────────────────────────────────────
// .ics генерация на клиенте.
// ─────────────────────────────────────────────────────────────────────────────
function icsDate(iso: string): string {
  // → 20260526T140000Z (UTC)
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}
function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function buildIcs(opts: {
  uid: string;
  startAt: string;
  endAt: string;
  title: string;
  location: string;
  description?: string;
}): string {
  const now = icsDate(new Date().toISOString());
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Black Scissors//Booking//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${opts.uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${icsDate(opts.startAt)}`,
    `DTEND:${icsDate(opts.endAt)}`,
    `SUMMARY:${icsEscape(opts.title)}`,
    `LOCATION:${icsEscape(opts.location)}`,
    opts.description ? `DESCRIPTION:${icsEscape(opts.description)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function downloadIcs(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
