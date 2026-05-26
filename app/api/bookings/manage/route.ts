// GET  /api/bookings/manage?token=
//   → 200 { booking, service, barber, canModify } | 410 expired | 404 (event gone)
// POST /api/bookings/manage
//   body { token, action:'cancel' } | { token, action:'reschedule', startAt }
//   → 200 { ok:true, booking? } | 409 slot_taken | 410 too_late | 410 expired | 404
import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import {
  getEvent,
  freebusy,
  deleteEvent,
  patchEvent,
  listSiteEvents,
  type CalendarEvent,
} from '@/lib/google-calendar';
import { computeAvailability } from '@/lib/availability';
import { verifyManageToken, signManageToken } from '@/lib/token';
import { manageActionSchema, flattenIssues } from '@/lib/validation';
import { sendCancellation, sendReschedule } from '@/lib/email';
import type { Booking, Service, Barber } from '@/lib/types';

export const dynamic = 'force-dynamic';

function eventToBooking(ev: CalendarEvent, service: Service | undefined): Booking {
  const startMs = Date.parse(ev.start);
  const endMs = service && Number.isNaN(Date.parse(ev.end))
    ? startMs + service.durationMin * 60000
    : Date.parse(ev.end);
  return {
    id: ev.eventId,
    barberId: ev.barberId,
    serviceId: ev.serviceId,
    customerName: ev.customerName,
    customerEmail: ev.customerEmail,
    customerPhone: ev.customerPhone,
    comment: ev.comment,
    startAt: ev.start,
    endAt: new Date(endMs).toISOString(),
    status: ev.status,
    locale: ev.locale,
    googleEventId: ev.eventId,
  };
}

async function resolve(ev: CalendarEvent) {
  const store = getStore();
  const [services, barbers, settings] = await Promise.all([
    store.getServices(),
    store.getBarbers(),
    store.getSettings(),
  ]);
  const service = services.find((s) => s.id === ev.serviceId);
  const barber = barbers.find((b) => b.id === ev.barberId);
  return { service, barber, settings };
}

function canModifyNow(startAt: string, minCancelHours: number): boolean {
  return Date.now() < Date.parse(startAt) - minCancelHours * 3600000;
}

// ── GET ───────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'expired' }, { status: 410 });
  }
  const v = await verifyManageToken(token);
  if (!v.ok) {
    if (v.reason === 'expired') return NextResponse.json({ error: 'expired' }, { status: 410 });
    return NextResponse.json({ error: 'expired' }, { status: 410 });
  }

  const ev = await getEvent(v.payload.calendarId, v.payload.eventId);
  if (!ev || ev.status === 'cancelled') {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const { service, barber, settings } = await resolve(ev);
  const booking = eventToBooking(ev, service);
  const canModify = canModifyNow(booking.startAt, settings.minCancelHours);

  return NextResponse.json(
    { booking, service: service ?? null, barber: barber ?? null, canModify },
    { status: 200 }
  );
}

// ── POST ──────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'validation', issues: [{ path: '', message: 'invalid_json' }] }, { status: 422 });
  }

  const parsed = manageActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation', issues: flattenIssues(parsed.error) }, { status: 422 });
  }
  const input = parsed.data;

  const v = await verifyManageToken(input.token);
  if (!v.ok) {
    return NextResponse.json({ error: 'expired' }, { status: 410 });
  }

  const ev = await getEvent(v.payload.calendarId, v.payload.eventId);
  if (!ev || ev.status === 'cancelled') {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const { service, barber, settings } = await resolve(ev);

  // Гард minCancelHours — общий для cancel и reschedule.
  if (!canModifyNow(ev.start, settings.minCancelHours)) {
    return NextResponse.json({ error: 'too_late' }, { status: 410 });
  }

  // ── CANCEL ────────────────────────────────────────────────────────────────
  if (input.action === 'cancel') {
    await deleteEvent(v.payload.calendarId, v.payload.eventId);
    if (service && barber) {
      const booking = eventToBooking({ ...ev, status: 'cancelled' }, service);
      await sendCancellation({ booking, service, barber, settings });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  // ── RESCHEDULE ──────────────────────────────────────────────────────────────
  const newStartMs = Date.parse(input.startAt);
  if (Number.isNaN(newStartMs)) {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'startAt', message: 'invalid_datetime' }] }, { status: 422 });
  }

  if (!service) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const newEndMs = newStartMs + service.durationMin * 60000;
  const newStartISO = new Date(newStartMs).toISOString();
  const newEndISO = new Date(newEndMs).toISOString();

  // Проверяем, что новый старт реально доступен у того же барбера (тот же движок §2),
  // ИСКЛЮЧАЯ собственный старый слот (он освободится при переносе).
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(newStartISO));

  const avail = await computeAvailability({ serviceId: service.id, barberId: ev.barberId, date });
  const oldStartMs = Date.parse(ev.start);
  const oldEndMs = Date.parse(ev.end);
  const offered = avail.slots.some((s) => Date.parse(s.start) === newStartMs);
  // Перекрытие со своим старым слотом допустимо (мы его двигаем).
  const overlapsOld = newStartMs < oldEndMs && newEndMs > oldStartMs;
  if (!offered && !overlapsOld) {
    return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
  }

  // Финальная анти-гонка: freebusy на новый интервал, игнорируя собственное событие.
  const busy = await freebusy(barber!.googleCalendarId, newStartISO, newEndISO);
  const conflict = busy.some((b) => {
    const bs = Date.parse(b.start);
    const be = Date.parse(b.end);
    if (bs < newEndMs && be > newStartMs) {
      // Свой старый интервал не считается конфликтом.
      const isSelf = bs === oldStartMs && be === oldEndMs;
      return !isSelf;
    }
    return false;
  });
  if (conflict) {
    return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
  }

  await patchEvent(v.payload.calendarId, v.payload.eventId, {
    start: newStartISO,
    end: newEndISO,
  });

  const booking = eventToBooking({ ...ev, start: newStartISO, end: newEndISO }, service);

  // Перевыпускаем токен с новым exp (визит сдвинулся), отдаём ссылку в письме.
  const exp = Math.floor(Math.max(newEndMs, Date.now() + 24 * 60 * 60000) / 1000);
  const newToken = await signManageToken({
    eventId: v.payload.eventId,
    calendarId: v.payload.calendarId,
    exp,
  });
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const manageUrl = `${siteUrl}/${booking.locale}/prenota/gestisci?token=${encodeURIComponent(newToken)}`;

  if (barber) {
    await sendReschedule({ booking, service, barber, settings, manageUrl, previousStartAt: ev.start });
  }

  return NextResponse.json({ ok: true, booking }, { status: 200 });
}
