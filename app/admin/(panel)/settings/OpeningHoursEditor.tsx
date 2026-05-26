'use client';

import { useState } from 'react';
import type { OpeningHour } from '@/lib/types';
import { getAdminDict, type AdminLocale } from '../../_i18n/dict';

// Editor orari vetrina del salone (7 giorni, toggle "chiuso" + inizio/fine).
// I campi seguono lo schema name="oh_<weekday>_*" letto dalla server action.

// Ordine visualizzazione Lun→Dom; le label arrivano dal dizionario (per weekday).
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function find(hours: OpeningHour[], wd: number): OpeningHour {
  return hours.find((h) => h.weekday === wd) || { weekday: wd, start: '', end: '', closed: true };
}

export function OpeningHoursEditor({ initial, locale }: { initial: OpeningHour[]; locale: AdminLocale }) {
  const t = getAdminDict(locale).openingHours;
  const [closed, setClosed] = useState<Record<number, boolean>>(() => {
    const map: Record<number, boolean> = {};
    for (const wd of WEEKDAY_ORDER) map[wd] = find(initial, wd).closed;
    return map;
  });

  return (
    <div className="ad-hours">
      {WEEKDAY_ORDER.map((weekday) => {
        const label = t.days[weekday];
        const h = find(initial, weekday);
        const isClosed = closed[weekday];
        return (
          <div
            className="ad-hours-row"
            key={weekday}
            style={{ gridTemplateColumns: '130px auto 1fr' }}
          >
            <span className="day">{label}</span>
            <label className="ad-check" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                name={`oh_${weekday}_closed`}
                defaultChecked={isClosed}
                onChange={(e) => setClosed((p) => ({ ...p, [weekday]: e.target.checked }))}
              />
              {t.closed}
            </label>
            <div className="ad-interval" style={{ opacity: isClosed ? 0.4 : 1 }}>
              <input
                type="time"
                className="ad-input"
                name={`oh_${weekday}_start`}
                defaultValue={h.start}
                disabled={isClosed}
                aria-label={t.openAria(label)}
              />
              <span className="sep">–</span>
              <input
                type="time"
                className="ad-input"
                name={`oh_${weekday}_end`}
                defaultValue={h.end}
                disabled={isClosed}
                aria-label={t.closeAria(label)}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
