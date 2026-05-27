import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { randomUUID } from 'crypto';
import type { Booking, Locale } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// Единый интерфейс календаря (контракт §4.4 PLAN.md).
// DEV/MOCK: всё хранится в data/dev-bookings.json — доступность и запись настоящие,
// без Google. PROD-ветка (googleapis) реализуется в WP-G при наличии GOOGLE_SA_*.
// ─────────────────────────────────────────────────────────────────────────────

export interface EventInput {
  start: string; // ISO
  end: string; // ISO
  serviceId: string;
  barberId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  comment?: string;
  locale: Locale;
  summary?: string;
}

interface MockEvent extends EventInput {
  eventId: string;
  calendarId: string;
  status: 'confirmed' | 'cancelled';
}

interface BusyInterval {
  start: string;
  end: string;
}

const DB_PATH = join(process.cwd(), 'data', 'dev-bookings.json');
const CAL_TZ = process.env.GOOGLE_CALENDAR_TIMEZONE || 'Europe/Rome';
const SITE_SOURCE = 'blackscissors-site';

/**
 * Нормализует PEM-ключ: убирает кавычки которые могли остаться от .env-файла,
 * разворачивает литерал "\n" в реальные переносы. Без этого Node OpenSSL падает
 * с ERR_OSSL_UNSUPPORTED при попытке подписи JWT.
 */
function normalizePrivateKey(raw: string): string {
  let k = raw.trim();
  if (
    (k.startsWith('"') && k.endsWith('"')) ||
    (k.startsWith("'") && k.endsWith("'"))
  ) {
    k = k.slice(1, -1);
  }
  return k.replace(/\\n/g, '\n');
}

/**
 * Креды service account из ENV. Поддерживаются два варианта:
 *  1) GOOGLE_SA_JSON — весь JSON-ключ файла одним полем (удобно для Vercel).
 *  2) GOOGLE_SA_CLIENT_EMAIL + GOOGLE_SA_PRIVATE_KEY — раздельно (legacy).
 *  Возвращает null если не настроено — тогда работаем в mock-режиме.
 */
function getServiceAccountCreds(): { client_email: string; private_key: string } | null {
  const raw = process.env.GOOGLE_SA_JSON;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { client_email?: string; private_key?: string };
      if (parsed.client_email && parsed.private_key) {
        return {
          client_email: parsed.client_email,
          private_key: normalizePrivateKey(parsed.private_key),
        };
      }
    } catch (err) {
      console.error('[google-calendar] failed to parse GOOGLE_SA_JSON:', err);
    }
  }
  const email = process.env.GOOGLE_SA_CLIENT_EMAIL;
  const key = process.env.GOOGLE_SA_PRIVATE_KEY;
  if (email && key) {
    return { client_email: email.trim(), private_key: normalizePrivateKey(key) };
  }
  return null;
}

const saCreds = getServiceAccountCreds();
const isMock = !saCreds;

/** Полная запись события для управления броней (используется GET manage). */
export interface CalendarEvent {
  eventId: string;
  calendarId: string;
  start: string; // ISO
  end: string; // ISO
  serviceId: string;
  barberId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  comment?: string;
  locale: Locale;
  summary?: string;
  status: 'confirmed' | 'cancelled';
}

function readMock(): MockEvent[] {
  if (!existsSync(DB_PATH)) return [];
  try {
    return JSON.parse(readFileSync(DB_PATH, 'utf8')) as MockEvent[];
  } catch {
    return [];
  }
}

function writeMock(events: MockEvent[]): void {
  mkdirSync(dirname(DB_PATH), { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(events, null, 2) + '\n', 'utf8');
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return new Date(aStart) < new Date(bEnd) && new Date(aEnd) > new Date(bStart);
}

// ─────────────────────────────────────────────────────────────────────────────
// PROD-ветка (googleapis, service account). Активна когда заданы GOOGLE_SA_*.
// Ленивый импорт, чтобы dev/mock не тянул googleapis. События с сайта помечаются
// extendedProperties.private.source = 'blackscissors-site' (docs/02 §3.1).
// ─────────────────────────────────────────────────────────────────────────────

let calendarClientPromise: Promise<unknown> | null = null;

async function getCalendarClient() {
  if (!calendarClientPromise) {
    calendarClientPromise = (async () => {
      if (!saCreds) throw new Error('google_sa_not_configured');
      const { google } = await import('googleapis');
      const auth = new google.auth.JWT({
        email: saCreds.client_email,
        key: saCreds.private_key,
        scopes: ['https://www.googleapis.com/auth/calendar'],
      });
      return google.calendar({ version: 'v3', auth });
    })();
  }
  return calendarClientPromise;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function eventToCalendarEvent(calendarId: string, ev: any): CalendarEvent {
  const priv = (ev.extendedProperties && ev.extendedProperties.private) || {};
  return {
    eventId: ev.id,
    calendarId,
    start: ev.start?.dateTime || ev.start?.date,
    end: ev.end?.dateTime || ev.end?.date,
    serviceId: priv.serviceId || '',
    barberId: priv.barberId || '',
    customerName: priv.customerName || '',
    customerEmail: priv.customerEmail || '',
    customerPhone: priv.customerPhone || undefined,
    comment: priv.comment || undefined,
    locale: (priv.locale as Locale) || 'it',
    summary: ev.summary || undefined,
    status: ev.status === 'cancelled' ? 'cancelled' : 'confirmed',
  };
}

function buildGoogleEventBody(evt: EventInput) {
  return {
    summary: evt.summary || `${evt.serviceId} — ${evt.barberId}`,
    description:
      `${evt.customerName} · ${evt.customerEmail}` +
      (evt.customerPhone ? ` · ${evt.customerPhone}` : '') +
      (evt.comment ? `\n${evt.comment}` : '') +
      `\nprenotato dal sito`,
    start: { dateTime: evt.start, timeZone: CAL_TZ },
    end: { dateTime: evt.end, timeZone: CAL_TZ },
    // Напоминания на календаре Marco: за день (email) и за 30 мин (popup).
    // Клиент в attendees НЕ добавляется — service account без Google Workspace
    // domain-wide delegation не имеет права рассылать invite-email (403).
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
    extendedProperties: {
      private: {
        source: SITE_SOURCE,
        serviceId: evt.serviceId,
        barberId: evt.barberId,
        customerName: evt.customerName,
        customerEmail: evt.customerEmail,
        customerPhone: evt.customerPhone || '',
        comment: evt.comment || '',
        locale: evt.locale,
      },
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function freebusy(
  calendarId: string,
  fromISO: string,
  toISO: string
): Promise<BusyInterval[]> {
  if (isMock) {
    return readMock()
      .filter(
        (e) =>
          e.calendarId === calendarId &&
          e.status === 'confirmed' &&
          overlaps(e.start, e.end, fromISO, toISO)
      )
      .map((e) => ({ start: e.start, end: e.end }));
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const res = await cal.freebusy.query({
    requestBody: { timeMin: fromISO, timeMax: toISO, items: [{ id: calendarId }] },
  });
  const busy = res.data.calendars?.[calendarId]?.busy || [];
  return busy.map((b: { start: string; end: string }) => ({ start: b.start, end: b.end }));
}

export async function insertEvent(
  calendarId: string,
  evt: EventInput
): Promise<{ eventId: string }> {
  if (isMock) {
    const events = readMock();
    const eventId = randomUUID();
    events.push({ ...evt, eventId, calendarId, status: 'confirmed' });
    writeMock(events);
    return { eventId };
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const res = await cal.events.insert({
    calendarId,
    requestBody: buildGoogleEventBody(evt),
  });
  return { eventId: res.data.id as string };
}

export async function patchEvent(
  calendarId: string,
  eventId: string,
  evt: Partial<EventInput>
): Promise<void> {
  if (isMock) {
    const events = readMock();
    const i = events.findIndex((e) => e.eventId === eventId && e.calendarId === calendarId);
    if (i === -1) throw new Error('event_not_found');
    events[i] = { ...events[i], ...evt };
    writeMock(events);
    return;
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const body: Record<string, unknown> = {};
  if (evt.start) body.start = { dateTime: evt.start, timeZone: CAL_TZ };
  if (evt.end) body.end = { dateTime: evt.end, timeZone: CAL_TZ };
  if (evt.summary) body.summary = evt.summary;
  await cal.events.patch({ calendarId, eventId, requestBody: body });
}

export async function deleteEvent(calendarId: string, eventId: string): Promise<void> {
  if (isMock) {
    const events = readMock();
    const i = events.findIndex((e) => e.eventId === eventId && e.calendarId === calendarId);
    if (i === -1) return;
    events[i].status = 'cancelled';
    writeMock(events);
    return;
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    await cal.events.delete({ calendarId, eventId });
  } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
    // Уже удалено/отсутствует → не ошибка для отмены.
    if (err?.code === 404 || err?.code === 410) return;
    throw err;
  }
}

/**
 * Возвращает одно событие по eventId или null если его нет/удалено.
 * Используется GET /api/bookings/manage для реконструкции брони.
 */
export async function getEvent(
  calendarId: string,
  eventId: string
): Promise<CalendarEvent | null> {
  if (isMock) {
    const ev = readMock().find((e) => e.eventId === eventId && e.calendarId === calendarId);
    if (!ev) return null;
    return {
      eventId: ev.eventId,
      calendarId: ev.calendarId,
      start: ev.start,
      end: ev.end,
      serviceId: ev.serviceId,
      barberId: ev.barberId,
      customerName: ev.customerName,
      customerEmail: ev.customerEmail,
      customerPhone: ev.customerPhone,
      comment: ev.comment,
      locale: ev.locale,
      summary: ev.summary,
      status: ev.status,
    };
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    const res = await cal.events.get({ calendarId, eventId });
    if (res.data.status === 'cancelled') return null;
    return eventToCalendarEvent(calendarId, res.data);
  } catch (err: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
    if (err?.code === 404 || err?.code === 410) return null;
    throw err;
  }
}

export async function listSiteEvents(
  calendarId: string,
  fromISO: string,
  toISO: string
): Promise<Booking[]> {
  if (isMock) {
    return readMock()
      .filter(
        (e) =>
          e.calendarId === calendarId &&
          e.status === 'confirmed' &&
          overlaps(e.start, e.end, fromISO, toISO)
      )
      .map(mockToBooking);
  }
  const cal = (await getCalendarClient()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const res = await cal.events.list({
    calendarId,
    timeMin: fromISO,
    timeMax: toISO,
    singleEvents: true,
    orderBy: 'startTime',
    privateExtendedProperty: `source=${SITE_SOURCE}`,
  });
  const items = (res.data.items || []) as any[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  return items
    .filter((ev) => ev.status !== 'cancelled')
    .map((ev) => calendarEventToBooking(eventToCalendarEvent(calendarId, ev)));
}

function mockToBooking(e: MockEvent): Booking {
  return {
    id: e.eventId,
    barberId: e.barberId,
    serviceId: e.serviceId,
    customerName: e.customerName,
    customerEmail: e.customerEmail,
    customerPhone: e.customerPhone,
    comment: e.comment,
    startAt: e.start,
    endAt: e.end,
    status: e.status,
    locale: e.locale,
    googleEventId: e.eventId,
  };
}

function calendarEventToBooking(e: CalendarEvent): Booking {
  return {
    id: e.eventId,
    barberId: e.barberId,
    serviceId: e.serviceId,
    customerName: e.customerName,
    customerEmail: e.customerEmail,
    customerPhone: e.customerPhone,
    comment: e.comment,
    startAt: e.start,
    endAt: e.end,
    status: e.status,
    locale: e.locale,
    googleEventId: e.eventId,
  };
}
