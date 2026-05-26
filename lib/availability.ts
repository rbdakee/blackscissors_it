// ─────────────────────────────────────────────────────────────────────────────
// lib/availability.ts — расчёт свободных слотов (docs/03 §2).
//
// TIMEZONE / DST (самое тонкое место):
//   Рабочие часы заданы как Europe/Rome wall-clock ("09:00"). Нам нужно превратить
//   `date` ("YYYY-MM-DD") + "HH:MM" в КОРРЕКТНЫЙ UTC-инстант, учитывая что у Рима
//   зимой UTC+1, летом UTC+2 (DST). Без сторонних библиотек делаем так:
//     1. romeOffsetMinutes(utcDate) — спрашиваем у Intl.DateTimeFormat
//        (timeZone:'Europe/Rome'), какие будут wall-clock компоненты у данного
//        UTC-инстанта, сравниваем с самим UTC → получаем смещение зоны на тот момент.
//     2. romeWallTimeToUtc(date,"HH:MM") — берём "наивную" UTC-интерпретацию стен-часов,
//        узнаём смещение Рима в эту дату и вычитаем его. Делаем это итеративно (2 шага),
//        что корректно разрешает почти все случаи, включая дни перехода DST.
//   Все вычисления интервалов/пересечений идут уже в UTC (Date эпоха) — однозначно.
// ─────────────────────────────────────────────────────────────────────────────

import { getStore } from './store';
import { freebusy } from './google-calendar';
import type { Barber, Service, Settings, Closure, WorkingHour, Slot } from './types';

const TZ = 'Europe/Rome';

/**
 * Смещение Europe/Rome (в минутах, +60 зимой / +120 летом) для данного UTC-инстанта.
 * Считаем как разницу между «как этот инстант выглядит в Риме» и самим инстантом.
 */
function romeOffsetMinutes(utc: Date): number {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = dtf.formatToParts(utc);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  let hour = get('hour');
  if (hour === 24) hour = 0; // некоторые движки дают "24" для полуночи
  // Время в Риме, выраженное как если бы это был UTC:
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), hour, get('minute'), get('second'));
  return Math.round((asUtc - utc.getTime()) / 60000);
}

/**
 * Превращает Europe/Rome wall-clock (date "YYYY-MM-DD" + минуты от полуночи) в UTC Date.
 * Итеративно уточняем смещение, чтобы корректно работать в дни перехода на летнее время.
 */
function romeWallToUtc(date: string, minutesFromMidnight: number): Date {
  const [y, m, d] = date.split('-').map(Number);
  const hour = Math.floor(minutesFromMidnight / 60);
  const min = minutesFromMidnight % 60;
  // Наивная интерпретация стен-часов как UTC.
  const naiveUtcMs = Date.UTC(y, m - 1, d, hour, min, 0);
  // Первое приближение смещения — по наивному инстанту.
  let offset = romeOffsetMinutes(new Date(naiveUtcMs));
  let utcMs = naiveUtcMs - offset * 60000;
  // Уточняем по полученному инстанту (разрешает граничные DST-случаи).
  const offset2 = romeOffsetMinutes(new Date(utcMs));
  if (offset2 !== offset) {
    offset = offset2;
    utcMs = naiveUtcMs - offset * 60000;
  }
  return new Date(utcMs);
}

function parseHHMM(s: string): number {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** weekday(date) по правилу JS getDay (0=Sun..6=Sat), считая дату как Rome-локальную. */
function weekdayOf(date: string): number {
  // Полдень Рима в этот день — безопасно от DST-границ; берём getUTCDay от UTC-инстанта.
  const noonUtc = romeWallToUtc(date, 12 * 60);
  return noonUtc.getUTCDay();
}

interface Interval {
  start: number; // epoch ms
  end: number; // epoch ms
}

function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && a.end > b.start;
}

/** Барбер делает услугу: service.barberIds пуст (все) или содержит barber.id. */
export function barberDoesService(barber: Barber, service: Service): boolean {
  return service.barberIds.length === 0 || service.barberIds.includes(barber.id);
}

/** Рабочие интервалы барбера на день (в UTC ms), отсортированные. */
function workingIntervals(barber: Barber, date: string, weekday: number): Interval[] {
  return barber.workingHours
    .filter((w: WorkingHour) => w.weekday === weekday)
    .map((w) => ({
      start: romeWallToUtc(date, parseHHMM(w.start)).getTime(),
      end: romeWallToUtc(date, parseHHMM(w.end)).getTime(),
    }))
    .filter((iv) => iv.end > iv.start)
    .sort((a, b) => a.start - b.start);
}

/** Закрытия, релевантные барберу (его личные + общесалонные) пересекающие день. */
function closureIntervals(closures: Closure[], barber: Barber, dayStart: number, dayEnd: number): Interval[] {
  return closures
    .filter((c) => c.barberId === null || c.barberId === barber.id)
    .map((c) => ({ start: new Date(c.start).getTime(), end: new Date(c.end).getTime() }))
    .filter((iv) => !Number.isNaN(iv.start) && !Number.isNaN(iv.end) && iv.end > iv.start)
    .filter((iv) => iv.start < dayEnd && iv.end > dayStart);
}

interface ComputeArgs {
  service: Service;
  barbers: Barber[]; // пул барберов (уже отфильтрован: активные + делают услугу)
  settings: Settings;
  closures: Closure[];
  date: string;
  now: Date;
}

interface BarberSlots {
  barberId: string;
  starts: number[]; // epoch ms доступных стартов
}

/**
 * Считает доступные старты для одного барбера на дату.
 * busy[] — занятость из календаря (freebusy), уже на этот день.
 */
function computeForBarber(
  barber: Barber,
  busy: Interval[],
  args: ComputeArgs
): number[] {
  const { service, settings, closures, date, now } = args;
  const D = service.durationMin;
  const S = settings.slotStepMin;
  const B = settings.bufferMin;
  const L = settings.leadTimeMin;
  const weekday = weekdayOf(date);

  const work = workingIntervals(barber, date, weekday);
  if (work.length === 0) return [];

  const dayStart = work[0].start;
  const dayEnd = work[work.length - 1].end;

  // Блокирующие интервалы = closures + busy, каждый расширен буфером B с обеих сторон.
  const blockRaw = [
    ...closureIntervals(closures, barber, dayStart, dayEnd),
    ...busy,
  ];
  const blocked: Interval[] = blockRaw.map((iv) => ({
    start: iv.start - B * 60000,
    end: iv.end + B * 60000,
  }));

  const leadCutoff = now.getTime() + L * 60000;
  const maxAdvance = now.getTime() + settings.maxAdvanceDays * 24 * 60 * 60000;

  const starts: number[] = [];
  const stepMs = S * 60000;
  const durMs = D * 60000;

  for (const interval of work) {
    // Кандидаты на сетке шага S внутри рабочего интервала.
    for (let t = interval.start; t + durMs <= interval.end; t += stepMs) {
      const cand: Interval = { start: t, end: t + durMs };
      if (t < leadCutoff) continue; // лид-тайм
      if (t > maxAdvance) continue; // горизонт записи
      if (blocked.some((bl) => overlaps(cand, bl))) continue; // занятость/закрытия+буфер
      starts.push(t);
    }
  }
  return starts;
}

export interface AvailabilityResult {
  date: string;
  durationMin: number;
  slots: Slot[];
}

/**
 * Главная функция. Возвращает доступные слоты для services+date (+опц. barberId).
 * Если serviceId/barberId не резолвятся в валидный пул — бросает Error('service_not_found')
 * или Error('barber_not_found'); вызывающий route мапит это в 422.
 */
export async function computeAvailability(params: {
  serviceId: string;
  barberId?: string | null;
  date: string;
  now?: Date;
}): Promise<AvailabilityResult> {
  const store = getStore();
  const [services, barbers, settings, closures] = await Promise.all([
    store.getServices(),
    store.getBarbers(),
    store.getSettings(),
    store.getClosures(),
  ]);

  const service = services.find((s) => s.id === params.serviceId && s.active);
  if (!service) throw new Error('service_not_found');

  const wantAny = !params.barberId || params.barberId === 'any';

  // Пул: активные барберы, делающие услугу, с подключённым календарём.
  let pool = barbers.filter(
    (b) => b.active && b.calendarConnected && barberDoesService(b, service)
  );

  if (!wantAny) {
    const chosen = pool.find((b) => b.id === params.barberId);
    if (!chosen) {
      // Барбер не существует/не активен/не делает услугу → 422.
      const exists = barbers.some((b) => b.id === params.barberId);
      throw new Error(exists ? 'barber_unavailable' : 'barber_not_found');
    }
    pool = [chosen];
  }

  const now = params.now ?? new Date();
  // Границы запроса freebusy — весь день в Риме с запасом, в UTC.
  const dayFromUtc = romeWallToUtc(params.date, 0).getTime();
  const dayToUtc = romeWallToUtc(params.date, 24 * 60).getTime();
  const fromISO = new Date(dayFromUtc).toISOString();
  const toISO = new Date(dayToUtc).toISOString();

  const args: ComputeArgs = { service, barbers: pool, settings, closures, date: params.date, now };

  const perBarber: BarberSlots[] = await Promise.all(
    pool.map(async (barber) => {
      const busyRaw = await freebusy(barber.googleCalendarId, fromISO, toISO);
      const busy: Interval[] = busyRaw
        .map((b) => ({ start: new Date(b.start).getTime(), end: new Date(b.end).getTime() }))
        .filter((iv) => !Number.isNaN(iv.start) && !Number.isNaN(iv.end));
      return { barberId: barber.id, starts: computeForBarber(barber, busy, args) };
    })
  );

  // Объединяем по времени старта: Slot.start ISO → список свободных барберов.
  const byStart = new Map<number, string[]>();
  for (const { barberId, starts } of perBarber) {
    for (const t of starts) {
      const arr = byStart.get(t);
      if (arr) arr.push(barberId);
      else byStart.set(t, [barberId]);
    }
  }

  const slots: Slot[] = [...byStart.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([t, ids]) => ({
      start: new Date(t).toISOString(),
      barberIds: ids.sort(
        (x, y) =>
          (pool.find((b) => b.id === x)?.sortOrder ?? 0) -
          (pool.find((b) => b.id === y)?.sortOrder ?? 0)
      ),
    }));

  return { date: params.date, durationMin: service.durationMin, slots };
}

// Re-export helper для конвертации Rome wall-clock — используется в bookings route
// при пересчёте/проверках, чтобы логика TZ жила в одном месте.
export { romeWallToUtc, romeOffsetMinutes };
