import Link from 'next/link';
import type { Barber } from '@/lib/types';
import { SubmitButton } from '../../_components/FormButtons';
import { WorkingHoursEditor } from '../../_components/WorkingHoursEditor';
import { CalendarOnboarding } from '../../_components/CalendarOnboarding';
import { getAdminDict, type AdminLocale } from '../../_i18n/dict';

// Form condiviso creazione/modifica barbiere. L'azione è già bindata (bind id).
export function BarberForm({
  action,
  barber,
  serviceAccountEmail,
  locale,
}: {
  action: (fd: FormData) => void | Promise<void>;
  barber?: Barber;
  serviceAccountEmail: string;
  locale: AdminLocale;
}) {
  const b = barber;
  const t = getAdminDict(locale).barbers;
  return (
    <div className="ad-content">
      <Link href="/admin/barbers" className="ad-back">
        {t.back}
      </Link>

      <form action={action} className="ad-form">
        <div className="ad-card">
          <div className="ad-card-title">{t.cardProfile}</div>
          <div className="ad-grid-2">
            <div className="ad-field">
              <label htmlFor="name">{t.fieldName}</label>
              <input id="name" name="name" className="ad-input" defaultValue={b?.name} required />
            </div>
            <div className="ad-field">
              <label htmlFor="slug">{t.fieldSlug}</label>
              <input
                id="slug"
                name="slug"
                className="ad-input"
                defaultValue={b?.slug}
                placeholder={t.slugPlaceholder}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="specializationIt">{t.fieldSpecializationIt}</label>
              <input
                id="specializationIt"
                name="specializationIt"
                className="ad-input"
                defaultValue={b?.specializationIt}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="specializationEn">{t.fieldSpecializationEn}</label>
              <input
                id="specializationEn"
                name="specializationEn"
                className="ad-input"
                defaultValue={b?.specializationEn}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="bioIt">{t.fieldBioIt}</label>
              <textarea id="bioIt" name="bioIt" className="ad-textarea" defaultValue={b?.bioIt} />
            </div>
            <div className="ad-field">
              <label htmlFor="bioEn">{t.fieldBioEn}</label>
              <textarea id="bioEn" name="bioEn" className="ad-textarea" defaultValue={b?.bioEn} />
            </div>
            <div className="ad-field">
              <label htmlFor="photoUrl">{t.fieldPhotoUrl}</label>
              <input
                id="photoUrl"
                name="photoUrl"
                className="ad-input"
                defaultValue={b?.photoUrl}
                placeholder={t.photoPlaceholder}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="sortOrder">{t.fieldSortOrder}</label>
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                className="ad-input"
                defaultValue={b?.sortOrder ?? ''}
              />
            </div>
          </div>
          <div className="ad-field" style={{ marginTop: 16 }}>
            <label className="ad-check">
              <input type="checkbox" name="active" defaultChecked={b ? b.active : true} />
              {t.activeCheckbox}
            </label>
          </div>
        </div>

        <div className="ad-card">
          <div className="ad-card-title">{t.cardWorkingHours}</div>
          <WorkingHoursEditor initial={b?.workingHours ?? []} locale={locale} />
        </div>

        <div className="ad-card">
          <div className="ad-card-title">{t.cardCalendarLink}</div>
          <CalendarOnboarding
            serviceAccountEmail={serviceAccountEmail}
            initialCalendarId={b?.googleCalendarId ?? ''}
            initialConnected={b?.calendarConnected ?? false}
            locale={locale}
          />
        </div>

        <div className="ad-form-actions">
          <SubmitButton locale={locale}>{b ? t.submitUpdate : t.submitCreate}</SubmitButton>
          <Link href="/admin/barbers" className="ad-btn ad-btn-ghost">
            {getAdminDict(locale).common.cancel}
          </Link>
        </div>
      </form>
    </div>
  );
}
