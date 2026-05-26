import Link from 'next/link';
import type { Barber, Closure } from '@/lib/types';
import { SubmitButton } from '../../_components/FormButtons';
import { getAdminDict, type AdminLocale } from '../../_i18n/dict';

// ISO → valore per <input type="datetime-local"> ("YYYY-MM-DDTHH:mm").
function toLocalInput(iso: string | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return iso.slice(0, 16);
}

export function ClosureForm({
  action,
  closure,
  barbers,
  locale,
}: {
  action: (fd: FormData) => void | Promise<void>;
  closure?: Closure;
  barbers: Barber[];
  locale: AdminLocale;
}) {
  const c = closure;
  const t = getAdminDict(locale).closures;
  return (
    <div className="ad-content">
      <Link href="/admin/closures" className="ad-back">
        {t.back}
      </Link>

      <form action={action} className="ad-form">
        <div className="ad-card">
          <div className="ad-card-title">{t.cardClosure}</div>
          <div className="ad-grid-2">
            <div className="ad-field">
              <label htmlFor="barberId">{t.fieldScope}</label>
              <select
                id="barberId"
                name="barberId"
                className="ad-select"
                defaultValue={c?.barberId ?? ''}
              >
                <option value="">{t.wholeSalon}</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="ad-field">
              <label htmlFor="reason">{t.fieldReason}</label>
              <input
                id="reason"
                name="reason"
                className="ad-input"
                defaultValue={c?.reason}
                placeholder={t.reasonPlaceholder}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="start">{t.fieldStart}</label>
              <input
                id="start"
                name="start"
                type="datetime-local"
                className="ad-input"
                defaultValue={toLocalInput(c?.start)}
                required
              />
            </div>
            <div className="ad-field">
              <label htmlFor="end">{t.fieldEnd}</label>
              <input
                id="end"
                name="end"
                type="datetime-local"
                className="ad-input"
                defaultValue={toLocalInput(c?.end)}
                required
              />
            </div>
          </div>
        </div>

        <div className="ad-form-actions">
          <SubmitButton locale={locale}>{c ? t.submitUpdate : t.submitCreate}</SubmitButton>
          <Link href="/admin/closures" className="ad-btn ad-btn-ghost">
            {getAdminDict(locale).common.cancel}
          </Link>
        </div>
      </form>
    </div>
  );
}
