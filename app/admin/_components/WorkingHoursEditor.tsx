'use client';

import { useState } from 'react';
import type { WorkingHour } from '@/lib/types';
import { getAdminDict, type AdminLocale } from '../_i18n/dict';

// Editor orari di lavoro del barbiere: più intervalli per giorno (pause).
// Serializza in un input hidden `workingHours` come JSON, letto dalla server action.

// Ordine visualizzazione Lun→Dom; le label arrivano dal dizionario (indicizzate per weekday).
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function WorkingHoursEditor({ initial, locale }: { initial: WorkingHour[]; locale: AdminLocale }) {
  const t = getAdminDict(locale).workingHours;
  const [hours, setHours] = useState<WorkingHour[]>(initial);

  function intervalsFor(weekday: number): WorkingHour[] {
    return hours.filter((h) => h.weekday === weekday);
  }

  function update(weekday: number, idx: number, patch: Partial<WorkingHour>) {
    setHours((prev) => {
      const ofDay = prev.filter((h) => h.weekday === weekday);
      const others = prev.filter((h) => h.weekday !== weekday);
      ofDay[idx] = { ...ofDay[idx], ...patch, weekday };
      return [...others, ...ofDay];
    });
  }

  function addInterval(weekday: number) {
    setHours((prev) => [...prev, { weekday, start: '09:00', end: '13:00' }]);
  }

  function removeInterval(weekday: number, idx: number) {
    setHours((prev) => {
      const ofDay = prev.filter((h) => h.weekday === weekday);
      const others = prev.filter((h) => h.weekday !== weekday);
      ofDay.splice(idx, 1);
      return [...others, ...ofDay];
    });
  }

  // Ordina per stabilità prima di serializzare.
  const serialized = JSON.stringify(
    [...hours].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))
  );

  return (
    <div>
      <input type="hidden" name="workingHours" value={serialized} />
      <div className="ad-hours">
        {WEEKDAY_ORDER.map((weekday) => {
          const label = t.days[weekday];
          const ivs = intervalsFor(weekday);
          return (
            <div className="ad-hours-row" key={weekday}>
              <span className="day">{label}</span>
              <span />
              <div className="ad-hours-intervals">
                {ivs.length === 0 && (
                  <span className="ad-hint" style={{ alignSelf: 'center' }}>
                    {t.rest}
                  </span>
                )}
                {ivs.map((iv, idx) => (
                  <div className="ad-interval" key={idx}>
                    <input
                      type="time"
                      className="ad-input"
                      aria-label={t.startAria(label, idx + 1)}
                      value={iv.start}
                      onChange={(e) => update(weekday, idx, { start: e.target.value })}
                    />
                    <span className="sep">–</span>
                    <input
                      type="time"
                      className="ad-input"
                      aria-label={t.endAria(label, idx + 1)}
                      value={iv.end}
                      onChange={(e) => update(weekday, idx, { end: e.target.value })}
                    />
                    <button
                      type="button"
                      className="ad-icon-btn"
                      aria-label={t.removeInterval}
                      onClick={() => removeInterval(weekday, idx)}
                    >
                      −
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="ad-icon-btn"
                aria-label={t.addInterval(label)}
                onClick={() => addInterval(weekday)}
              >
                +
              </button>
            </div>
          );
        })}
      </div>
      <p className="ad-hint" style={{ marginTop: 8 }}>
        {t.hint}
      </p>
    </div>
  );
}
