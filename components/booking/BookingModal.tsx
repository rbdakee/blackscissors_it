'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  type FormEvent,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { Service, Barber } from '@/lib/types';
import { useBooking } from './BookingProvider';
import {
  ANY_BARBER,
  buildDays,
  barbersForService,
  serviceName,
  serviceDesc,
  barberSpec,
  formatTime,
  formatDateShort,
  formatDateLong,
  makeBookingFormSchema,
  buildIcs,
  downloadIcs,
  formatPhoneIt,
  type DayCell,
  type AvailabilitySlot,
  type AvailabilityResponse,
  type CreateBookingResponse,
} from './bookingUtils';

type Step = 1 | 2 | 3 | 4 | 5 | 6;

interface FormState {
  name: string;
  email: string;
  phone: string;
  comment: string;
  consent: boolean;
  company: string; // honeypot
}

const EMPTY_FORM: FormState = {
  name: '',
  email: '',
  phone: '',
  comment: '',
  consent: false,
  company: '',
};

export function BookingModal() {
  const { open, close, serviceSlug, barberSlug, catalog } = useBooking();
  const t = useTranslations('booking');
  const locale = useLocale();

  const { services, barbers, settings } = catalog;
  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  // ── Шаговый state (модалка владеет шагами; провайдер владеет open/close + preselect)
  const [step, setStep] = useState<Step>(1);
  const [service, setService] = useState<Service | null>(null);
  const [barberId, setBarberId] = useState<string | null>(null); // ANY_BARBER | id | null
  const [day, setDay] = useState<DayCell | null>(null);
  const [startAt, setStartAt] = useState<string | null>(null); // ISO выбранного слота
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  // availability
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [durationMin, setDurationMin] = useState<number | null>(null);
  const [availLoading, setAvailLoading] = useState(false);
  const [availError, setAvailError] = useState(false);

  // submit
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateBookingResponse | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const availReqId = useRef(0);

  const dow = useMemo(() => t.raw('dow') as string[], [t]);
  const mon = useMemo(() => t.raw('mon') as string[], [t]);
  const days = useMemo(() => buildDays(settings), [settings]);

  // Барберы, доступные для выбранной услуги.
  const barberOptions = useMemo(
    () => barbersForService(service, barbers),
    [service, barbers],
  );

  // ── Сброс state
  const reset = useCallback(() => {
    setStep(1);
    setService(null);
    setBarberId(null);
    setDay(null);
    setStartAt(null);
    setForm(EMPTY_FORM);
    setSlots([]);
    setDurationMin(null);
    setAvailLoading(false);
    setAvailError(false);
    setSubmitting(false);
    setFormErrors({});
    setSubmitError(null);
    setResult(null);
  }, []);

  // ── Применяем preselect при открытии (как openBooking(e,'taglio-uomo') в прототипе)
  useEffect(() => {
    if (!open) return;
    triggerRef.current = (document.activeElement as HTMLElement) ?? null;
    reset();

    let nextStep: Step = 1;
    let svc: Service | null = null;
    if (serviceSlug) {
      svc = activeServices.find((s) => s.slug === serviceSlug) ?? null;
      if (svc) {
        setService(svc);
        nextStep = 2;
      }
    }
    if (barberSlug) {
      const b = barbers.find((x) => x.slug === barberSlug && x.active);
      if (b) {
        setBarberId(b.id);
        // прыгаем на Data только если барбер валиден; если ещё нет услуги — на шаг 3 всё равно,
        // но пользователь сможет вернуться. По прототипу: barber preselect → step 3.
        nextStep = svc ? 3 : 3;
      }
    }
    setStep(nextStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ── Lock body scroll + Esc
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === 'Tab') trapFocus(e);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ── Перемещаем фокус в модалку при открытии; возвращаем триггеру при закрытии
  useEffect(() => {
    if (open && cardRef.current) {
      const focusable = cardRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      focusable?.focus();
    }
  }, [open, step]);

  const handleClose = useCallback(() => {
    close();
    reset();
    const trigger = triggerRef.current;
    if (trigger && typeof trigger.focus === 'function') {
      setTimeout(() => trigger.focus(), 0);
    }
  }, [close, reset]);

  const trapFocus = (e: KeyboardEvent) => {
    const root = cardRef.current;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // ── Availability fetch (шаг 4)
  const fetchAvailability = useCallback(async () => {
    if (!service || !day) return;
    const reqId = ++availReqId.current;
    setAvailLoading(true);
    setAvailError(false);
    setSlots([]);
    setSubmitError(null);
    try {
      const params = new URLSearchParams();
      params.set('serviceId', service.id);
      // "любой барбер" → НЕ отправляем barberId
      if (barberId && barberId !== ANY_BARBER) params.set('barberId', barberId);
      params.set('date', day.iso);
      const res = await fetch(`/api/availability?${params.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`availability ${res.status}`);
      const data: AvailabilityResponse = await res.json();
      if (reqId !== availReqId.current) return; // устаревший ответ
      setSlots(Array.isArray(data.slots) ? data.slots : []);
      setDurationMin(data.durationMin ?? service.durationMin);
    } catch {
      if (reqId !== availReqId.current) return;
      setAvailError(true);
    } finally {
      if (reqId === availReqId.current) setAvailLoading(false);
    }
  }, [service, day, barberId]);

  // когда заходим на шаг 4 (или меняется день/услуга/барбер при активном шаге 4) — грузим
  useEffect(() => {
    if (open && step === 4) fetchAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, step, day, service, barberId]);

  // ── Навигация
  const needsForStep: Record<number, boolean> = {
    1: !!service,
    2: !!barberId,
    3: !!day,
    4: !!startAt,
  };
  const canNext = step >= 5 ? true : needsForStep[step] !== false;

  const goNext = async () => {
    if (step === 5) {
      await submitBooking();
      return;
    }
    setStep((s) => Math.min(6, s + 1) as Step);
  };
  const goPrev = () => setStep((s) => Math.max(1, s - 1) as Step);

  // ── Selections
  const pickService = (s: Service) => {
    setService(s);
    // если ранее выбранный барбер больше не делает эту услугу — сбрасываем
    setBarberId((prev) => {
      if (!prev || prev === ANY_BARBER) return prev;
      const ok = barbersForService(s, barbers).some((b) => b.id === prev);
      return ok ? prev : null;
    });
    setStartAt(null);
  };
  const pickBarber = (id: string) => {
    setBarberId(id);
    setStartAt(null);
  };
  const pickDay = (cell: DayCell) => {
    if (cell.closed) return;
    setDay(cell);
    setStartAt(null);
    setStep(4);
  };
  const pickSlot = (iso: string) => setStartAt(iso);

  // ── Submit (шаг 5 → POST /api/bookings)
  const submitBooking = async () => {
    setSubmitError(null);
    setFormErrors({});

    const schema = makeBookingFormSchema((k) => t(`details.${k}`));
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !errs[key]) errs[key] = issue.message;
      }
      setFormErrors(errs);
      return;
    }
    if (!service || !startAt) {
      setSubmitError(t('details.generic'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: service.id,
          barberId: barberId === ANY_BARBER ? null : barberId,
          startAt,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          comment: form.comment.trim() || undefined,
          consent: true,
          locale,
          company: '',
        }),
      });

      if (res.status === 201) {
        const data: CreateBookingResponse = await res.json();
        setResult(data);
        setStep(6);
        return;
      }
      if (res.status === 409) {
        // slot just taken → назад на шаг 4, refetch
        setStep(4);
        setStartAt(null);
        setSubmitError(t('details.slotTaken'));
        await fetchAvailability();
        return;
      }
      if (res.status === 422) {
        const data = await res.json().catch(() => null);
        const errs: Record<string, string> = {};
        if (data?.issues && Array.isArray(data.issues)) {
          for (const iss of data.issues) {
            const key = String(iss?.path?.[0] ?? iss?.field ?? '');
            if (key && !errs[key]) errs[key] = iss?.message ?? t('details.generic');
          }
        }
        if (Object.keys(errs).length) setFormErrors(errs);
        else setSubmitError(t('details.generic'));
        return;
      }
      setSubmitError(t('details.generic'));
    } catch {
      setSubmitError(t('details.generic'));
    } finally {
      setSubmitting(false);
    }
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!submitting) submitBooking();
  };

  // ── Done helpers (.ics + map)
  const chosenBarber: Barber | null =
    barberId && barberId !== ANY_BARBER
      ? barbers.find((b) => b.id === barberId) ?? null
      : null;

  const handleDownloadIcs = () => {
    if (!result || !service) return;
    const b = result.booking;
    const title = t('icsTitle', { service: serviceName(service, locale) });
    const ics = buildIcs({
      uid: `${b.id}@blackscissors`,
      startAt: b.startAt,
      endAt: b.endAt,
      title,
      location: settings.contacts.address,
      description: `${serviceName(service, locale)} · ${chosenBarber ? chosenBarber.name : t('done.any')}`,
    });
    downloadIcs('black-scissors.ics', ics);
  };

  const openMap = () => {
    if (settings.contacts.mapsUrl) {
      window.open(settings.contacts.mapsUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (!open) return null;

  // ── Summary line
  const summaryBits: string[] = [];
  if (service) summaryBits.push(serviceName(service, locale));
  if (barberId)
    summaryBits.push(
      barberId === ANY_BARBER ? t('barber.anyName') : (chosenBarber?.name ?? ''),
    );
  if (day) summaryBits.push(formatDateShort(day, dow, mon));
  if (startAt) summaryBits.push(formatTime(startAt, settings.timezone));

  const priceLabel = (s: Service) =>
    s.priceFrom
      ? t('service.priceFrom', { price: s.priceEur })
      : t('service.price', { price: s.priceEur });

  const stepKeys = ['service', 'barber', 'date', 'time', 'details', 'done'] as const;

  return (
    <div
      className="modal open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bk-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-card" ref={cardRef}>
        <div className="modal-head">
          <h3 id="bk-title">
            {t('title')} <small>{t('titleSub')}</small>
          </h3>
          <button className="close-x" onClick={handleClose} aria-label={t('close')}>
            ✕
          </button>
        </div>

        {/* Stepper */}
        <div className="stepper" id="stepper">
          {stepKeys.map((key, i) => {
            const n = i + 1;
            const cls =
              n === step ? 'step active' : n < step ? 'step done' : 'step';
            return (
              <div className={cls} data-step={n} key={key}>
                <div className="n">{n}</div>
                <span>{t(`steps.${key}`)}</span>
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="modal-body" id="modalBody">
          {step === 1 && (
            <>
              <h4>{t('service.heading')}</h4>
              <div className="option-list">
                {activeServices.map((s) => (
                  <div
                    key={s.id}
                    className={`option-row ${service?.id === s.id ? 'sel' : ''}`}
                    onClick={() => pickService(s)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        pickService(s);
                      }
                    }}
                  >
                    <div className="check" />
                    <div>
                      <div className="label">{serviceName(s, locale)}</div>
                      <div className="desc">{serviceDesc(s, locale)}</div>
                    </div>
                    <div className="pricelbl">
                      {priceLabel(s)}
                      <span className="d">{t('done.durationMin', { min: s.durationMin })}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h4>{t('barber.heading')}</h4>
              <div className="option-list">
                {/* Qualsiasi maestro */}
                <div
                  className={`option-row ${barberId === ANY_BARBER ? 'sel' : ''}`}
                  onClick={() => pickBarber(ANY_BARBER)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      pickBarber(ANY_BARBER);
                    }
                  }}
                >
                  <div className="check" />
                  <div>
                    <div className="label">{t('barber.anyName')}</div>
                    <div className="desc">{t('barber.anyDesc')}</div>
                  </div>
                  <div
                    className="pricelbl"
                    style={{
                      fontSize: 11,
                      fontFamily: "'Archivo', sans-serif",
                      fontWeight: 700,
                      letterSpacing: '.18em',
                      color: 'var(--cream-dim)',
                    }}
                  >
                    {t('barber.anyTag')}
                  </div>
                </div>
                {barberOptions.map((b) => (
                  <div
                    key={b.id}
                    className={`option-row ${barberId === b.id ? 'sel' : ''}`}
                    onClick={() => pickBarber(b.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        pickBarber(b.id);
                      }
                    }}
                  >
                    <div className="check" />
                    <div>
                      <div className="label">{b.name}</div>
                      <div className="desc">{barberSpec(b, locale)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h4>{t('date.heading')}</h4>
              <div className="day-strip" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
                {days.slice(0, 7).map((d) => (
                  <DayCellView key={d.iso} cell={d} sel={day?.iso === d.iso} dow={dow} mon={mon} onPick={pickDay} />
                ))}
              </div>
              {days.length > 7 && (
                <div className="day-strip" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
                  {days.slice(7, 14).map((d) => (
                    <DayCellView key={d.iso} cell={d} sel={day?.iso === d.iso} dow={dow} mon={mon} onPick={pickDay} />
                  ))}
                </div>
              )}
              {days.length > 14 && (
                <div className="day-strip" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
                  {days.slice(14, 21).map((d) => (
                    <DayCellView key={d.iso} cell={d} sel={day?.iso === d.iso} dow={dow} mon={mon} onPick={pickDay} />
                  ))}
                </div>
              )}
              <p className="body" style={{ fontSize: 13, marginTop: 8 }}>
                {t('date.note', { days: days.length })}
              </p>
            </>
          )}

          {step === 4 && (
            <>
              <h4>
                {t('time.heading', { date: day ? formatDateLong(day, dow, mon) : '' })}
              </h4>
              {availLoading && <p className="body">{t('time.loading')}</p>}
              {!availLoading && availError && (
                <p className="body">
                  {t('time.error')}{' '}
                  <button
                    className="btn btn-ghost btn-small"
                    style={{ marginLeft: 8 }}
                    onClick={fetchAvailability}
                  >
                    {t('time.retry')}
                  </button>
                </p>
              )}
              {!availLoading && !availError && slots.length === 0 && (
                <p className="body">{t('time.empty')}</p>
              )}
              {!availLoading && !availError && slots.length > 0 && (
                <div className="slot-grid">
                  {slots.map((sl) => {
                    const label = formatTime(sl.start, settings.timezone);
                    const sel = startAt === sl.start;
                    return (
                      <div
                        key={sl.start}
                        className={`slot ${sel ? 'sel' : ''}`}
                        onClick={() => pickSlot(sl.start)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            pickSlot(sl.start);
                          }
                        }}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              )}
              {submitError && (
                <p className="body" style={{ color: 'var(--red-bright)', marginTop: 12 }}>
                  {submitError}
                </p>
              )}
            </>
          )}

          {step === 5 && (
            <form onSubmit={onFormSubmit} noValidate>
              <h4>{t('details.heading')}</h4>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="bk-name">{t('details.name')}</label>
                  <input
                    id="bk-name"
                    placeholder={t('details.namePlaceholder')}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    aria-invalid={!!formErrors.name}
                  />
                  {formErrors.name && (
                    <span style={{ color: 'var(--red-bright)', fontSize: 12 }}>{formErrors.name}</span>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="bk-email">{t('details.email')}</label>
                  <input
                    id="bk-email"
                    type="email"
                    placeholder={t('details.emailPlaceholder')}
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    aria-invalid={!!formErrors.email}
                  />
                  {formErrors.email && (
                    <span style={{ color: 'var(--red-bright)', fontSize: 12 }}>{formErrors.email}</span>
                  )}
                </div>
              </div>
              <div className="field">
                <label htmlFor="bk-phone">{t('details.phone')}</label>
                <input
                  id="bk-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={t('details.phonePlaceholder')}
                  value={form.phone}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phone: formatPhoneIt(e.target.value) }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="bk-comment">{t('details.comment')}</label>
                <textarea
                  id="bk-comment"
                  rows={3}
                  placeholder={t('details.commentPlaceholder')}
                  value={form.comment}
                  onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                />
              </div>

              {/* Honeypot — visually hidden, off-screen, не таб-фокусируется */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: '-9999px',
                  width: 1,
                  height: 1,
                  overflow: 'hidden',
                }}
              >
                <label htmlFor="bk-company">Company</label>
                <input
                  id="bk-company"
                  name="company"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.company}
                  onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                />
              </div>

              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => setForm((f) => ({ ...f, consent: e.target.checked }))}
                  aria-invalid={!!formErrors.consent}
                />
                <span>{t('details.consent')}</span>
              </label>
              {formErrors.consent && (
                <p style={{ color: 'var(--red-bright)', fontSize: 12, marginTop: 6 }}>
                  {formErrors.consent}
                </p>
              )}
              {submitError && (
                <p className="body" style={{ color: 'var(--red-bright)', marginTop: 12 }}>
                  {submitError}
                </p>
              )}
              {/* submit-кнопка в футере; этот скрытый submit ловит Enter в инпутах */}
              <button type="submit" style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />
            </form>
          )}

          {step === 6 && result && (
            <div className="done-screen">
              <div className="ico">✓</div>
              <h3>{t('done.heading')}</h3>
              <div className="script">{t('done.script')}</div>
              <p className="body">
                {t('done.emailedTo', { email: form.email || t('done.yourEmail') })}
              </p>
              <div className="booking-details">
                <dl>
                  <dt>{t('done.service')}</dt>
                  <dd>{service ? serviceName(service, locale) : '—'}</dd>
                  <dt>{t('done.barber')}</dt>
                  <dd>{chosenBarber ? chosenBarber.name : t('done.any')}</dd>
                  <dt>{t('done.when')}</dt>
                  <dd>
                    {day ? formatDateShort(day, dow, mon) : '—'} ·{' '}
                    {startAt ? formatTime(startAt, settings.timezone) : '—'}
                  </dd>
                  <dt>{t('done.duration')}</dt>
                  <dd>
                    {t('done.durationMin', {
                      min: durationMin ?? service?.durationMin ?? '—',
                    })}
                  </dd>
                  <dt>{t('done.total')}</dt>
                  <dd style={{ color: 'var(--red-bright)' }}>
                    {service ? (service.priceFrom ? t('service.priceFrom', { price: service.priceEur }) : t('service.price', { price: service.priceEur })) : '—'}
                  </dd>
                  <dt>{t('done.where')}</dt>
                  <dd>{settings.contacts.address || '—'}</dd>
                </dl>
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  justifyContent: 'center',
                  marginTop: 24,
                  flexWrap: 'wrap',
                }}
              >
                <button className="btn btn-ghost btn-small" onClick={handleDownloadIcs}>
                  {t('done.ics')}
                </button>
                {settings.contacts.mapsUrl && (
                  <button className="btn btn-ghost btn-small" onClick={openMap}>
                    {t('done.map')}
                  </button>
                )}
                {result.manageUrl && (
                  <a
                    className="btn btn-ghost btn-small"
                    href={result.manageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('done.manage')}
                  </a>
                )}
                <button className="btn btn-primary btn-small" onClick={handleClose}>
                  {t('done.doneBtn')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step < 6 && (
          <div className="modal-foot" id="modalFoot">
            <div className="summary" id="summary">
              {summaryBits.length === 0 ? (
                t('summaryStep', { step })
              ) : (
                <span>
                  {service && <b>{serviceName(service, locale)}</b>}
                  {summaryBits.slice(service ? 1 : 0).map((bit, i) => (
                    <span key={i}> · {bit}</span>
                  ))}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {step > 1 && (
                <button className="btn btn-ghost btn-small" onClick={goPrev} disabled={submitting}>
                  {t('back')}
                </button>
              )}
              <button
                className="btn btn-primary btn-small"
                onClick={goNext}
                disabled={!canNext || submitting}
                style={!canNext || submitting ? { opacity: 0.4, pointerEvents: 'none' } : undefined}
              >
                {step === 5
                  ? submitting
                    ? t('details.submitting')
                    : t('confirm')
                  : t('next')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── День (вынесен, чтобы держать render() чистым)
function DayCellView({
  cell,
  sel,
  dow,
  mon,
  onPick,
}: {
  cell: DayCell;
  sel: boolean;
  dow: string[];
  mon: string[];
  onPick: (c: DayCell) => void;
}) {
  return (
    <div
      className={`day ${cell.closed ? 'dis' : ''} ${sel ? 'sel' : ''}`}
      onClick={() => !cell.closed && onPick(cell)}
      role={cell.closed ? undefined : 'button'}
      tabIndex={cell.closed ? -1 : 0}
      aria-disabled={cell.closed}
      onKeyDown={(e) => {
        if (!cell.closed && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onPick(cell);
        }
      }}
    >
      <div className="dow">{dow[cell.dow]}</div>
      <div className="dnum">{cell.dnum}</div>
      <div className="dmon">{mon[cell.monthIdx]}</div>
    </div>
  );
}
