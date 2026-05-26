'use client';

import { useState } from 'react';
import { getAdminDict, type AdminLocale } from '../_i18n/dict';

// Onboarding Google Calendar (docs/03 §4): istruzioni passo-passo + e-mail del
// service account da copiare + campo Calendar ID + "Verifica accesso" che chiama
// /api/admin/verify-calendar (test freebusy). In mock l'esito è OK per i dev id.

type Status = 'idle' | 'checking' | 'ok' | 'fail';

export function CalendarOnboarding({
  serviceAccountEmail,
  initialCalendarId,
  initialConnected,
  locale,
}: {
  serviceAccountEmail: string;
  initialCalendarId: string;
  initialConnected: boolean;
  locale: AdminLocale;
}) {
  const t = getAdminDict(locale).calendar;
  const [calendarId, setCalendarId] = useState(initialCalendarId);
  const [status, setStatus] = useState<Status>(initialConnected ? 'ok' : 'idle');
  const [message, setMessage] = useState<string>('');
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(serviceAccountEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard non disponibile — ignora */
    }
  }

  async function verify() {
    if (!calendarId.trim()) {
      setStatus('fail');
      setMessage(t.errNoId);
      return;
    }
    setStatus('checking');
    setMessage('');
    try {
      const res = await fetch('/api/admin/verify-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calendarId: calendarId.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatus('ok');
        setMessage(data.message || t.okDefault);
      } else {
        setStatus('fail');
        setMessage(data.message || t.failDefault);
      }
    } catch {
      setStatus('fail');
      setMessage(t.errNetwork);
    }
  }

  return (
    <div>
      {/* Il valore corrente del Calendar ID viaggia col form di salvataggio. */}
      <input type="hidden" name="googleCalendarId" value={calendarId} />
      {/* calendarConnected viene impostato in base allo stato di verifica. */}
      <input type="hidden" name="calendarConnected" value={status === 'ok' ? '1' : '0'} />

      <ol className="ad-steps">
        <li>
          {t.step1Pre}
          <strong>{t.step1Strong}</strong>
          {t.step1Post}
        </li>
        <li>
          {t.step2Pre}
          <strong>{t.step2Strong1}</strong>
          {t.step2Mid}
          <strong>{t.step2Strong2}</strong>
          {t.step2Post}
        </li>
        <li>{t.step3}</li>
        <li>
          {t.step4Pre}
          <strong>{t.step4Strong}</strong>
          {t.step4Post}
        </li>
        <li>
          {t.step5Pre}
          <strong>{t.step5Strong}</strong>
          {t.step5Post}
        </li>
        <li>
          {t.step6Pre}
          <strong>{t.step6Strong}</strong>
          {t.step6Post}
        </li>
      </ol>

      <div className="ad-copy-row">
        <code>{serviceAccountEmail}</code>
        <button type="button" className="ad-btn ad-btn-ghost ad-btn-sm" onClick={copyEmail}>
          {copied ? t.copied : t.copyEmail}
        </button>
      </div>

      <div className="ad-verify-row" style={{ marginTop: 16 }}>
        <div className="ad-field">
          <label htmlFor="cal-id-input">{t.calendarIdLabel}</label>
          <input
            id="cal-id-input"
            className="ad-input"
            value={calendarId}
            onChange={(e) => {
              setCalendarId(e.target.value);
              if (status === 'ok') setStatus('idle');
            }}
            placeholder={t.calendarIdPlaceholder}
          />
        </div>
        <button
          type="button"
          className="ad-btn ad-btn-primary"
          onClick={verify}
          disabled={status === 'checking'}
        >
          {status === 'checking' ? t.verifying : t.verify}
        </button>
      </div>

      <div style={{ marginTop: 12 }}>
        {status === 'ok' && (
          <div className="ad-alert ad-alert-ok">
            ✓ {message || t.okConnected}
          </div>
        )}
        {status === 'fail' && <div className="ad-alert ad-alert-error">{message}</div>}
        {status === 'idle' && !initialConnected && (
          <div className="ad-alert ad-alert-info">
            {t.infoNotVerifiedPre}
            <code>dev-*</code>
            {t.infoNotVerifiedPost}
          </div>
        )}
      </div>
    </div>
  );
}
