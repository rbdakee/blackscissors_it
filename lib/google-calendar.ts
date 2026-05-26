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

const isMock = !process.env.GOOGLE_SA_CLIENT_EMAIL || !process.env.GOOGLE_SA_PRIVATE_KEY;
const DB_PATH = join(process.cwd(), 'data', 'dev-bookings.json');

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

function realNotImplemented(): never {
  throw new Error(
    'Real Google Calendar integration not implemented yet (WP-G). ' +
      'Unset GOOGLE_SA_* to use the dev mock, or implement the googleapis branch.'
  );
}

export async function freebusy(
  calendarId: string,
  fromISO: string,
  toISO: string
): Promise<BusyInterval[]> {
  if (!isMock) realNotImplemented();
  return readMock()
    .filter(
      (e) =>
        e.calendarId === calendarId &&
        e.status === 'confirmed' &&
        overlaps(e.start, e.end, fromISO, toISO)
    )
    .map((e) => ({ start: e.start, end: e.end }));
}

export async function insertEvent(
  calendarId: string,
  evt: EventInput
): Promise<{ eventId: string }> {
  if (!isMock) realNotImplemented();
  const events = readMock();
  const eventId = randomUUID();
  events.push({ ...evt, eventId, calendarId, status: 'confirmed' });
  writeMock(events);
  return { eventId };
}

export async function patchEvent(
  calendarId: string,
  eventId: string,
  evt: Partial<EventInput>
): Promise<void> {
  if (!isMock) realNotImplemented();
  const events = readMock();
  const i = events.findIndex((e) => e.eventId === eventId && e.calendarId === calendarId);
  if (i === -1) throw new Error('event_not_found');
  events[i] = { ...events[i], ...evt };
  writeMock(events);
}

export async function deleteEvent(calendarId: string, eventId: string): Promise<void> {
  if (!isMock) realNotImplemented();
  const events = readMock();
  const i = events.findIndex((e) => e.eventId === eventId && e.calendarId === calendarId);
  if (i === -1) return;
  events[i].status = 'cancelled';
  writeMock(events);
}

export async function listSiteEvents(
  calendarId: string,
  fromISO: string,
  toISO: string
): Promise<Booking[]> {
  if (!isMock) realNotImplemented();
  return readMock()
    .filter(
      (e) =>
        e.calendarId === calendarId &&
        e.status === 'confirmed' &&
        overlaps(e.start, e.end, fromISO, toISO)
    )
    .map((e) => ({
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
    }));
}
