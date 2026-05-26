'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  buildDays,
  formatDuration,
  formatDateTimeLong,
  formatTime,
  localizedServiceName,
  type AvailabilityResponse,
  type AvailabilitySlot,
  type DayCell,
  type ManageData,
  type ManageSettings,
} from './manageUtils';

type View = 'loading' | 'invalid' | 'loaded' | 'cancelled' | 'rescheduled';
type SlotState = 'idle' | 'loading' | 'error' | 'empty' | 'ready';

interface Props {
  token: string;
  settings: ManageSettings;
}

export function ManageClient({ token, settings }: Props) {
  const t = useTranslations('manage');
  const locale = useLocale();

  const dow = t.raw('dow') as string[];
  const mon = t.raw('mon') as string[];

  const [view, setView] = useState<View>(token ? 'loading' : 'invalid');
  const [noToken] = useState(!token);
  const [data, setData] = useState<ManageData | null>(null);

  // cancel flow
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  // reschedule flow
  const [reschedOpen, setReschedOpen] = useState(false);
  const [days] = useState<DayCell[]>(() => buildDays(settings));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [slotState, setSlotState] = useState<SlotState>('idle');
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  const [busy, setBusy] = useState(false); // POST in flight (cancel/reschedule)
  const [actionError, setActionError] = useState<string | null>(null);

  // ── Initial GET ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/bookings/manage?token=${encodeURIComponent(token)}`, {
          cache: 'no-store',
        });
        if (!alive) return;
        if (res.status === 200) {
          setData((await res.json()) as ManageData);
          setView('loaded');
        } else {
          // 410 expired / 404 not_found → friendly invalid card
          setView('invalid');
        }
      } catch {
        if (alive) setView('invalid');
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  // ── Load slots for a day (same service + barber as the booking) ─────────────
  const loadSlots = useCallback(
    async (dayIso: string) => {
      if (!data?.service || !data?.barber) return;
      setSlotState('loading');
      setSlots([]);
      setSelectedSlot(null);
      try {
        const url =
          `/api/availability?serviceId=${encodeURIComponent(data.service.id)}` +
          `&barberId=${encodeURIComponent(data.barber.id)}` +
          `&date=${encodeURIComponent(dayIso)}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
          setSlotState('error');
          return;
        }
        const json = (await res.json()) as AvailabilityResponse;
        if (json.slots.length === 0) {
          setSlotState('empty');
        } else {
          setSlots(json.slots);
          setSlotState('ready');
        }
      } catch {
        setSlotState('error');
      }
    },
    [data],
  );

  const onPickDay = (iso: string) => {
    setSelectedDay(iso);
    setActionError(null);
    void loadSlots(iso);
  };

  // ── Cancel ──────────────────────────────────────────────────────────────────
  const doCancel = async () => {
    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch('/api/bookings/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action: 'cancel' }),
      });
      if (res.status === 200) {
        setView('cancelled');
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (res.status === 410 && body?.error === 'too_late') {
        // mark as no longer modifiable → "call us" notice shown on the card
        setConfirmingCancel(false);
        setData((d) => (d ? { ...d, canModify: false } : d));
      } else if (res.status === 410 || res.status === 404) {
        setView('invalid');
      } else {
        setActionError(t('genericError'));
      }
    } catch {
      setActionError(t('genericError'));
    } finally {
      setBusy(false);
    }
  };

  // ── Reschedule ────────────────────────────────────────────────────────────
  const doReschedule = async () => {
    if (!selectedSlot) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await fetch('/api/bookings/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, action: 'reschedule', startAt: selectedSlot }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 200 && body?.booking) {
        setData((d) => (d ? { ...d, booking: body.booking } : d));
        setView('rescheduled');
        return;
      }
      if (res.status === 409) {
        // slot just taken → refresh the day's slots + show message
        setActionError(t('reschedule.slotTaken'));
        if (selectedDay) void loadSlots(selectedDay);
      } else if (res.status === 410 && body?.error === 'too_late') {
        setReschedOpen(false);
        setData((d) => (d ? { ...d, canModify: false } : d));
      } else if (res.status === 410 || res.status === 404) {
        setView('invalid');
      } else {
        setActionError(t('genericError'));
      }
    } catch {
      setActionError(t('genericError'));
    } finally {
      setBusy(false);
    }
  };

  // ── Render shell ────────────────────────────────────────────────────────────
  const homeHref = `/${locale}`;
  const phone = settings.phone;
  const telHref = `tel:${phone.replace(/[^+\d]/g, '')}`;

  return (
    <main className="manage-wrap">
      <style>{wrapStyles}</style>
      <div className="manage-card">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <a href={homeHref} className="manage-brand poster" aria-label="Black Scissors">
            Black Scissors
          </a>
        </div>

        {view === 'loading' && <LoadingState label={t('loading')} />}

        {view === 'invalid' && (
          <InvalidState
            t={t}
            noToken={noToken}
            phone={phone}
            telHref={telHref}
            homeHref={homeHref}
          />
        )}

        {view === 'cancelled' && (
          <div className="done-screen">
            <div className="ico" aria-hidden="true">✓</div>
            <h3>{t('cancel.doneTitle')}</h3>
            <div className="script">{t('cancel.doneScript')}</div>
            <p className="body">{t('cancel.doneBody')}</p>
            <div className="manage-actions" style={{ marginTop: 24 }}>
              <a href={homeHref} className="btn btn-primary btn-small">
                {t('cancel.rebook')}
              </a>
            </div>
          </div>
        )}

        {view === 'rescheduled' && data && (
          <div className="done-screen">
            <div className="ico" aria-hidden="true">✓</div>
            <h3>{t('reschedule.doneTitle')}</h3>
            <div className="script">{t('reschedule.doneScript')}</div>
            <p className="body">{t('reschedule.doneBody')}</p>
            <BookingDetails t={t} data={data} settings={settings} locale={locale} dow={dow} mon={mon} />
            <div className="manage-actions" style={{ marginTop: 24 }}>
              <a href={homeHref} className="btn btn-ghost btn-small">
                {t('backHome')}
              </a>
            </div>
          </div>
        )}

        {view === 'loaded' && data && (
          <>
            <div className="manage-head">
              <div className="eyebrow">{t('eyebrow')}</div>
              <h1 className="manage-title poster">{t('title')}</h1>
            </div>

            <BookingDetails t={t} data={data} settings={settings} locale={locale} dow={dow} mon={mon} />

            {/* Too-late notice (canModify=false) */}
            {!data.canModify && (
              <div className="manage-notice" role="note">
                <h4 className="poster">{t('tooLate.title')}</h4>
                <p className="body">{t('tooLate.body')}</p>
                <a href={telHref} className="btn btn-primary btn-small" style={{ marginTop: 14 }}>
                  {t('tooLate.cta')} · {phone}
                </a>
              </div>
            )}

            {/* Action buttons (canModify=true, not already in a sub-flow) */}
            {data.canModify && !reschedOpen && !confirmingCancel && (
              <div className="manage-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => {
                    setConfirmingCancel(true);
                    setActionError(null);
                  }}
                >
                  {t('actions.cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-small"
                  onClick={() => {
                    setReschedOpen(true);
                    setActionError(null);
                  }}
                >
                  {t('actions.reschedule')}
                </button>
              </div>
            )}

            {/* Inline cancel confirm */}
            {data.canModify && confirmingCancel && (
              <div className="manage-confirm" role="alertdialog" aria-label={t('cancel.confirmTitle')}>
                <h4 className="poster">{t('cancel.confirmTitle')}</h4>
                <p className="body">{t('cancel.confirmBody')}</p>
                {actionError && <p className="manage-error">{actionError}</p>}
                <div className="manage-actions" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => setConfirmingCancel(false)}
                    disabled={busy}
                  >
                    {t('cancel.confirmNo')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    onClick={doCancel}
                    disabled={busy}
                  >
                    {busy ? t('cancel.working') : t('cancel.confirmYes')}
                  </button>
                </div>
              </div>
            )}

            {/* Reschedule picker */}
            {data.canModify && reschedOpen && (
              <div className="manage-reschedule">
                <h4 className="manage-section-title">{t('reschedule.title')}</h4>

                {/* Day strip */}
                <p className="manage-pick-label">{t('reschedule.pickDay')}</p>
                <div className="day-strip" style={{ gridTemplateColumns: 'repeat(7,1fr)' }}>
                  {days.map((d) => {
                    const sel = selectedDay === d.iso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        className={`day${d.closed ? ' dis' : ''}${sel ? ' sel' : ''}`}
                        disabled={d.closed}
                        aria-pressed={sel}
                        onClick={() => onPickDay(d.iso)}
                      >
                        <div className="dow">{dow[d.dow]}</div>
                        <div className="dnum">{d.dnum}</div>
                        <div className="dmon">{mon[d.monthIdx]}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Slots */}
                {selectedDay && (
                  <div className="manage-slots">
                    <p className="manage-pick-label">{t('reschedule.pickTime')}</p>
                    {slotState === 'loading' && (
                      <p className="body manage-muted">{t('reschedule.loadingSlots')}</p>
                    )}
                    {slotState === 'empty' && (
                      <p className="body manage-muted">{t('reschedule.noSlots')}</p>
                    )}
                    {slotState === 'error' && (
                      <p className="manage-error">{t('reschedule.slotsError')}</p>
                    )}
                    {slotState === 'ready' && (
                      <div className="slot-grid">
                        {slots.map((s) => {
                          const sel = selectedSlot === s.start;
                          return (
                            <button
                              key={s.start}
                              type="button"
                              className={`slot${sel ? ' sel' : ''}`}
                              aria-pressed={sel}
                              onClick={() => {
                                setSelectedSlot(s.start);
                                setActionError(null);
                              }}
                            >
                              {formatTime(s.start, settings.timezone, locale)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {actionError && <p className="manage-error" style={{ marginTop: 14 }}>{actionError}</p>}

                <div className="manage-actions" style={{ marginTop: 20 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => {
                      setReschedOpen(false);
                      setSelectedDay(null);
                      setSelectedSlot(null);
                      setSlotState('idle');
                      setActionError(null);
                    }}
                    disabled={busy}
                  >
                    {t('reschedule.back')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-small"
                    onClick={doReschedule}
                    disabled={busy || !selectedSlot}
                    style={!selectedSlot ? { opacity: 0.4 } : undefined}
                  >
                    {busy ? t('reschedule.working') : t('reschedule.confirm')}
                  </button>
                </div>
              </div>
            )}

            {/* generic action error outside sub-flows */}
            {actionError && !confirmingCancel && !reschedOpen && (
              <p className="manage-error" style={{ marginTop: 14 }}>{actionError}</p>
            )}

            <div className="manage-foot">
              <a href={homeHref} className="manage-link">
                ← {t('backHome')}
              </a>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function LoadingState({ label }: { label: string }) {
  return (
    <div className="done-screen" aria-busy="true">
      <div className="manage-spinner" aria-hidden="true" />
      <p className="body manage-muted" style={{ marginTop: 18 }}>{label}</p>
    </div>
  );
}

function InvalidState({
  t,
  noToken,
  phone,
  telHref,
  homeHref,
}: {
  t: ReturnType<typeof useTranslations>;
  noToken: boolean;
  phone: string;
  telHref: string;
  homeHref: string;
}) {
  return (
    <div className="done-screen">
      <div className="ico manage-ico-bad" aria-hidden="true">!</div>
      <h3>{t('invalid.title')}</h3>
      <p className="body" style={{ maxWidth: 420, margin: '12px auto 0' }}>
        {noToken ? t('invalid.noToken') : t('invalid.body')}
      </p>
      <div className="manage-actions" style={{ marginTop: 24 }}>
        <a href={homeHref} className="btn btn-ghost btn-small">{t('backHome')}</a>
        <a href={telHref} className="btn btn-primary btn-small">{t('callUs')} · {phone}</a>
      </div>
    </div>
  );
}

function BookingDetails({
  t,
  data,
  settings,
  locale,
  dow,
  mon,
}: {
  t: ReturnType<typeof useTranslations>;
  data: ManageData;
  settings: ManageSettings;
  locale: string;
  dow: string[];
  mon: string[];
}) {
  const { booking, service, barber } = data;
  const whenLabel = formatDateTimeLong(booking.startAt, settings.timezone, locale, dow, mon);
  const durationLabel = service ? formatDuration(service.durationMin, t) : '—';
  const statusLabel =
    booking.status === 'cancelled' ? t('status.cancelled') : t('status.confirmed');

  return (
    <div className="booking-details manage-details">
      <dl>
        <dt>{t('details.service')}</dt>
        <dd>{localizedServiceName(service, locale)}</dd>
        <dt>{t('details.barber')}</dt>
        <dd>{barber?.name ?? '—'}</dd>
        <dt>{t('details.when')}</dt>
        <dd>{whenLabel}</dd>
        <dt>{t('details.duration')}</dt>
        <dd>{durationLabel}</dd>
        <dt>{t('details.name')}</dt>
        <dd>{booking.customerName || '—'}</dd>
        <dt>{t('details.where')}</dt>
        <dd>{settings.address}</dd>
        <dt>{t('details.status')}</dt>
        <dd
          style={{
            color: booking.status === 'cancelled' ? 'var(--cream-dim)' : 'var(--red-bright)',
          }}
        >
          {statusLabel}
        </dd>
      </dl>
    </div>
  );
}

// ── Scoped layout styles (wrapper + states not covered by global classes) ───────
const wrapStyles = `
.manage-wrap{min-height:100vh;min-height:100svh;display:flex;align-items:flex-start;justify-content:center;padding:64px 24px 96px}
.manage-card{width:100%;max-width:600px;background:var(--bg-elevated);border:1px solid var(--line);padding:36px 32px}
.manage-brand{display:inline-block;font-size:30px;letter-spacing:.06em;color:var(--cream);text-decoration:none}
.manage-brand:hover{color:var(--red-bright)}
.manage-head{text-align:center;margin-bottom:24px}
.manage-title{font-size:44px;color:var(--cream);letter-spacing:.04em;margin-top:6px}
.manage-details{margin:0 auto 24px;max-width:100%}
.manage-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.manage-notice,.manage-confirm{border:1px solid var(--line);background:rgba(10,10,10,.5);padding:22px;margin-top:8px;text-align:center}
.manage-notice h4,.manage-confirm h4{font-size:24px;letter-spacing:.04em;color:var(--cream);margin-bottom:10px}
.manage-notice .body,.manage-confirm .body{color:var(--cream-dim)}
.manage-reschedule{border-top:1px solid var(--line);margin-top:24px;padding-top:24px}
.manage-section-title{font-family:"Archivo",sans-serif;font-weight:800;font-size:14px;letter-spacing:.22em;text-transform:uppercase;color:var(--cream);margin-bottom:18px}
.manage-pick-label{font-family:"Archivo",sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--cream-dim);margin:0 0 10px}
.manage-slots{margin-top:18px}
.manage-muted{color:var(--cream-dim);font-size:14px}
.manage-error{color:var(--red-bright);font-size:13px;font-family:"Archivo",sans-serif;letter-spacing:.02em;margin:8px 0 0}
.manage-foot{margin-top:28px;text-align:center;border-top:1px solid var(--line);padding-top:20px}
.manage-link{font-family:"Archivo",sans-serif;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--cream-dim);text-decoration:none}
.manage-link:hover{color:var(--red-bright)}
.manage-ico-bad{border-color:var(--cream-dim);color:var(--cream-dim);box-shadow:none;font-weight:700}
.day{background:transparent;font:inherit}
.slot{background:transparent;width:100%}
.manage-spinner{width:54px;height:54px;margin:0 auto;border:3px solid var(--line);border-top-color:var(--red-bright);border-radius:50%;animation:manage-spin .9s linear infinite}
@keyframes manage-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.manage-spinner{animation-duration:2.4s}}
@media (max-width:560px){.manage-card{padding:28px 20px}.manage-title{font-size:36px}}
`;
