import Link from 'next/link';
import type { Barber, Service } from '@/lib/types';
import { SubmitButton } from '../../_components/FormButtons';
import { getAdminDict, type AdminLocale } from '../../_i18n/dict';

export function ServiceForm({
  action,
  service,
  barbers,
  locale,
}: {
  action: (fd: FormData) => void | Promise<void>;
  service?: Service;
  barbers: Barber[];
  locale: AdminLocale;
}) {
  const s = service;
  const selected = new Set(s?.barberIds ?? []);
  const t = getAdminDict(locale).services;

  return (
    <div className="ad-content">
      <Link href="/admin/services" className="ad-back">
        {t.back}
      </Link>

      <form action={action} className="ad-form">
        <div className="ad-card">
          <div className="ad-card-title">{t.cardData}</div>
          <div className="ad-grid-2">
            <div className="ad-field">
              <label htmlFor="nameIt">{t.fieldNameIt}</label>
              <input id="nameIt" name="nameIt" className="ad-input" defaultValue={s?.nameIt} required />
            </div>
            <div className="ad-field">
              <label htmlFor="nameEn">{t.fieldNameEn}</label>
              <input id="nameEn" name="nameEn" className="ad-input" defaultValue={s?.nameEn} />
            </div>
            <div className="ad-field">
              <label htmlFor="slug">{t.fieldSlug}</label>
              <input
                id="slug"
                name="slug"
                className="ad-input"
                defaultValue={s?.slug}
                placeholder={t.slugPlaceholder}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="category">{t.fieldCategory}</label>
              <select id="category" name="category" className="ad-select" defaultValue={s?.category ?? 'uomo'}>
                <option value="uomo">{t.catMen}</option>
                <option value="donna">{t.catWomen}</option>
              </select>
            </div>
            <div className="ad-field">
              <label htmlFor="descIt">{t.fieldDescIt}</label>
              <textarea id="descIt" name="descIt" className="ad-textarea" defaultValue={s?.descIt} />
            </div>
            <div className="ad-field">
              <label htmlFor="descEn">{t.fieldDescEn}</label>
              <textarea id="descEn" name="descEn" className="ad-textarea" defaultValue={s?.descEn} />
            </div>
          </div>

          <div className="ad-grid-3" style={{ marginTop: 18 }}>
            <div className="ad-field">
              <label htmlFor="durationMin">{t.fieldDuration}</label>
              <input
                id="durationMin"
                name="durationMin"
                type="number"
                min={5}
                step={5}
                className="ad-input"
                defaultValue={s?.durationMin ?? 30}
                required
              />
            </div>
            <div className="ad-field">
              <label htmlFor="priceEur">{t.fieldPrice}</label>
              <input
                id="priceEur"
                name="priceEur"
                type="number"
                min={0}
                step={1}
                className="ad-input"
                defaultValue={s?.priceEur ?? 0}
                required
              />
            </div>
            <div className="ad-field">
              <label htmlFor="sortOrder">{t.fieldSortOrder}</label>
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                className="ad-input"
                defaultValue={s?.sortOrder ?? ''}
              />
            </div>
          </div>

          <div className="ad-field" style={{ marginTop: 16 }}>
            <label className="ad-check">
              <input type="checkbox" name="priceFrom" defaultChecked={s?.priceFrom ?? false} />
              {t.priceFromCheckbox}
            </label>
            <label className="ad-check">
              <input type="checkbox" name="active" defaultChecked={s ? s.active : true} />
              {t.activeCheckbox}
            </label>
          </div>
        </div>

        <div className="ad-card">
          <div className="ad-card-title">{t.cardBarbers}</div>
          <p className="ad-hint" style={{ marginBottom: 12 }}>
            {t.barbersHint}
          </p>
          <div className="ad-multi">
            {barbers.map((b) => (
              <label key={b.id}>
                <input type="checkbox" name="barberIds" value={b.id} defaultChecked={selected.has(b.id)} />
                {b.name}
              </label>
            ))}
            {barbers.length === 0 && <span className="ad-hint">{t.noBarbers}</span>}
          </div>
        </div>

        <div className="ad-form-actions">
          <SubmitButton locale={locale}>{s ? t.submitUpdate : t.submitCreate}</SubmitButton>
          <Link href="/admin/services" className="ad-btn ad-btn-ghost">
            {getAdminDict(locale).common.cancel}
          </Link>
        </div>
      </form>
    </div>
  );
}
