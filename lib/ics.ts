// ─────────────────────────────────────────────────────────────────────────────
// lib/ics.ts — серверная генерация .ics для писем брони.
// METHOD:REQUEST + ATTENDEE → Gmail / Apple Mail рендерят карточку события
// с кнопками RSVP. Это наш фолбэк, потому что Service Account без Google
// Workspace DWD не имеет права добавлять attendees в Google Calendar event
// (см. lib/google-calendar.ts → buildGoogleEventBody).
// ─────────────────────────────────────────────────────────────────────────────

import type { Booking, Service, Barber, Settings, Locale } from './types';

interface IcsContext {
  booking: Booking;
  service: Service;
  barber: Barber;
  settings: Settings;
  /** Метод: REQUEST для подтверждения/переноса, CANCEL для отмены. */
  method?: 'REQUEST' | 'CANCEL';
  /** UID существующего события (для CANCEL и переноса — тот же что в REQUEST). */
  uid?: string;
  /** Инкрементируется при изменении (перенос/отмена). По умолчанию 0. */
  sequence?: number;
}

function icsDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function esc(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function serviceName(s: Service, locale: Locale): string {
  return locale === 'it' ? s.nameIt : s.nameEn;
}

function fromEmailForIcs(): string {
  return (
    process.env.BOOKING_FROM_EMAIL ||
    process.env.ICS_ORGANIZER_EMAIL ||
    'onboarding@resend.dev'
  );
}

export function buildBookingIcs(ctx: IcsContext): string {
  const { booking, service, barber, settings } = ctx;
  const method = ctx.method ?? 'REQUEST';
  const sequence = ctx.sequence ?? 0;
  const uid = ctx.uid || `${booking.id}@blackscissors`;
  const now = icsDate(new Date().toISOString());
  const status = method === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED';

  const title = `${serviceName(service, booking.locale)} · ${barber.name}`;
  const description =
    `${serviceName(service, booking.locale)} con ${barber.name}\n` +
    `Cliente: ${booking.customerName}\n` +
    (booking.customerPhone ? `Tel: ${booking.customerPhone}\n` : '') +
    (booking.comment ? `Note: ${booking.comment}\n` : '');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Black Scissors//Booking//IT',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${icsDate(booking.startAt)}`,
    `DTEND:${icsDate(booking.endAt)}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${status}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}`,
    `LOCATION:${esc(settings.contacts.address)}`,
    `ORGANIZER;CN=Black Scissors:mailto:${fromEmailForIcs()}`,
    `ATTENDEE;CN=${esc(booking.customerName)};RSVP=TRUE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION:mailto:${booking.customerEmail}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Reminder',
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
