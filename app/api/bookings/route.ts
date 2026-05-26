// POST /api/bookings
// body { serviceId, barberId|null, startAt, name, email, phone?, comment?, consent:true, locale, company? }
// → 201 { booking: Booking, manageUrl }
// → 409 { error:'slot_taken' }
// → 422 { error:'validation', issues }
import { NextRequest, NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { freebusy, insertEvent, listSiteEvents } from '@/lib/google-calendar';
import { computeAvailability, barberDoesService } from '@/lib/availability';
import { createBookingSchema, flattenIssues } from '@/lib/validation';
import { signManageToken } from '@/lib/token';
import { sendBookingConfirmation } from '@/lib/email';
import type { Booking, Barber } from '@/lib/types';

export const dynamic = 'force-dynamic';

function dayStr(iso: string): string {
  // YYYY-MM-DD в Europe/Rome — для пересчёта availability того же дня.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'validation', issues: [{ path: '', message: 'invalid_json' }] }, { status: 422 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'validation', issues: flattenIssues(parsed.error) }, { status: 422 });
  }
  const data = parsed.data;

  // Honeypot: непустое company → бот. Возвращаем 422 как обычную ошибку валидации.
  if (data.company && data.company.trim() !== '') {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'company', field: 'company', message: 'spam' }] }, { status: 422 });
  }

  const store = getStore();
  const [services, barbers, settings, closures] = await Promise.all([
    store.getServices(),
    store.getBarbers(),
    store.getSettings(),
    store.getClosures(),
  ]);

  const service = services.find((s) => s.id === data.serviceId && s.active);
  if (!service) {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'serviceId', field: 'serviceId', message: 'service_not_found' }] }, { status: 422 });
  }

  const startMs = Date.parse(data.startAt);
  if (Number.isNaN(startMs)) {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'startAt', field: 'startAt', message: 'invalid_datetime' }] }, { status: 422 });
  }
  const endMs = startMs + service.durationMin * 60000;
  const startISO = new Date(startMs).toISOString();
  const endISO = new Date(endMs).toISOString();

  // Серверная проверка лид-тайма и горизонта записи.
  const now = Date.now();
  if (startMs < now + settings.leadTimeMin * 60000) {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'startAt', field: 'startAt', message: 'too_soon' }] }, { status: 422 });
  }
  if (startMs > now + settings.maxAdvanceDays * 24 * 60 * 60000) {
    return NextResponse.json({ error: 'validation', issues: [{ path: 'startAt', field: 'startAt', message: 'too_far' }] }, { status: 422 });
  }

  const wantAny = !data.barberId || data.barberId === 'any';
  const date = dayStr(startISO);

  // Резолвим барбера. Должен быть свободен ровно на этот старт (через availability).
  let chosen: Barber | undefined;

  if (!wantAny) {
    chosen = barbers.find((b) => b.id === data.barberId);
    if (!chosen || !chosen.active || !chosen.calendarConnected || !barberDoesService(chosen, service)) {
      return NextResponse.json({ error: 'validation', issues: [{ path: 'barberId', field: 'barberId', message: 'barber_unavailable' }] }, { status: 422 });
    }
  } else {
    // Свободные на этот старт барберы — берём из availability того же дня.
    const avail = await computeAvailability({ serviceId: service.id, barberId: null, date, now: new Date(now) });
    const slot = avail.slots.find((s) => Date.parse(s.start) === startMs);
    const freeIds = slot ? slot.barberIds : [];
    if (freeIds.length === 0) {
      return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
    }
    // Стратегия: наименее загруженный в этот день (меньше всего confirmed-броней),
    // fallback — первый по sortOrder.
    const candidates = barbers.filter((b) => freeIds.includes(b.id));
    const dayFrom = new Date(new Date(startISO).setUTCHours(0, 0, 0, 0)).toISOString();
    const dayTo = new Date(new Date(startISO).setUTCHours(23, 59, 59, 999)).toISOString();
    const loads = await Promise.all(
      candidates.map(async (b) => ({
        b,
        load: (await listSiteEvents(b.googleCalendarId, dayFrom, dayTo)).length,
      }))
    );
    loads.sort((a, z) => a.load - z.load || a.b.sortOrder - z.b.sortOrder);
    chosen = loads[0].b;
  }

  // ── Критичная секция против двойной брони ──────────────────────────────────
  // Повторный freebusy выбранного барбера прямо перед insert на [start, end].
  const busyNow = await freebusy(chosen.googleCalendarId, startISO, endISO);
  const busyOverlap = busyNow.some(
    (b) => Date.parse(b.start) < endMs && Date.parse(b.end) > startMs
  );
  if (busyOverlap) {
    return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
  }
  // Closures выбранного барбера/салона на этот интервал тоже блокируют.
  const closureHit = closures
    .filter((c) => c.barberId === null || c.barberId === chosen!.id)
    .some((c) => {
      const cs = Date.parse(c.start);
      const ce = Date.parse(c.end);
      return !Number.isNaN(cs) && !Number.isNaN(ce) && cs < endMs && ce > startMs;
    });
  if (closureHit) {
    return NextResponse.json({ error: 'slot_taken' }, { status: 409 });
  }

  const summary = `${data.locale === 'it' ? service.nameIt : service.nameEn} — ${chosen.name}`;
  const { eventId } = await insertEvent(chosen.googleCalendarId, {
    start: startISO,
    end: endISO,
    serviceId: service.id,
    barberId: chosen.id,
    customerName: data.name,
    customerEmail: data.email,
    customerPhone: data.phone || undefined,
    comment: data.comment || undefined,
    locale: data.locale,
    summary,
  });

  // Токен управления: exp = время визита (или хотя бы +1 день, чтобы можно было
  // открыть страницу даже у самого визита).
  const exp = Math.floor(Math.max(endMs, now + 24 * 60 * 60000) / 1000);
  const token = await signManageToken({ eventId, calendarId: chosen.googleCalendarId, exp });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const manageUrl = `${siteUrl}/${data.locale}/prenota/gestisci?token=${encodeURIComponent(token)}`;

  const booking: Booking = {
    id: eventId,
    barberId: chosen.id,
    serviceId: service.id,
    customerName: data.name,
    customerEmail: data.email,
    customerPhone: data.phone || undefined,
    comment: data.comment || undefined,
    startAt: startISO,
    endAt: endISO,
    status: 'confirmed',
    locale: data.locale,
    googleEventId: eventId,
  };

  // Письма — не валим запрос если что-то упало (внутри уже safe).
  await sendBookingConfirmation({ booking, service, barber: chosen, settings, manageUrl });

  return NextResponse.json({ booking, manageUrl }, { status: 201 });
}
