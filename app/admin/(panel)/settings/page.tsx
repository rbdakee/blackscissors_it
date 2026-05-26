import { getStore } from '@/lib/store';
import { PageHeader } from '../../_components/PageHeader';
import { SubmitButton } from '../../_components/FormButtons';
import { updateSettings } from '../../_actions/settings';
import { getAdminT } from '../../_i18n/locale';
import { OpeningHoursEditor } from './OpeningHoursEditor';

export const dynamic = 'force-dynamic';

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const { locale, t } = await getAdminT();
  const tset = t.settings;
  const s = await getStore().getSettings();

  return (
    <>
      <PageHeader title={tset.title} subtitle={tset.subtitle} />
      <div className="ad-content">
        {saved && <div className="ad-alert ad-alert-ok" style={{ marginBottom: 20 }}>{tset.saved}</div>}

        <form action={updateSettings} className="ad-form">
          <div className="ad-card">
            <div className="ad-card-title">{tset.cardRules}</div>
            <div className="ad-grid-3">
              <div className="ad-field">
                <label htmlFor="leadTimeMin">{tset.fieldLeadTime}</label>
                <input id="leadTimeMin" name="leadTimeMin" type="number" min={0} className="ad-input" defaultValue={s.leadTimeMin} />
                <span className="ad-hint">{tset.leadTimeHint}</span>
              </div>
              <div className="ad-field">
                <label htmlFor="slotStepMin">{tset.fieldSlotStep}</label>
                <input id="slotStepMin" name="slotStepMin" type="number" min={5} step={5} className="ad-input" defaultValue={s.slotStepMin} />
              </div>
              <div className="ad-field">
                <label htmlFor="bufferMin">{tset.fieldBuffer}</label>
                <input id="bufferMin" name="bufferMin" type="number" min={0} className="ad-input" defaultValue={s.bufferMin} />
              </div>
              <div className="ad-field">
                <label htmlFor="maxAdvanceDays">{tset.fieldMaxAdvance}</label>
                <input id="maxAdvanceDays" name="maxAdvanceDays" type="number" min={1} className="ad-input" defaultValue={s.maxAdvanceDays} />
              </div>
              <div className="ad-field">
                <label htmlFor="minCancelHours">{tset.fieldMinCancel}</label>
                <input id="minCancelHours" name="minCancelHours" type="number" min={0} className="ad-input" defaultValue={s.minCancelHours} />
              </div>
              <div className="ad-field">
                <label htmlFor="timezone">{tset.fieldTimezone}</label>
                <input id="timezone" name="timezone" className="ad-input" defaultValue={s.timezone} />
              </div>
            </div>
          </div>

          <div className="ad-card">
            <div className="ad-card-title">{tset.cardContacts}</div>
            <div className="ad-grid-2">
              <div className="ad-field">
                <label htmlFor="phone">{tset.fieldPhone}</label>
                <input id="phone" name="phone" className="ad-input" defaultValue={s.contacts.phone} />
              </div>
              <div className="ad-field">
                <label htmlFor="whatsapp">{tset.fieldWhatsapp}</label>
                <input id="whatsapp" name="whatsapp" className="ad-input" defaultValue={s.contacts.whatsapp} />
              </div>
              <div className="ad-field">
                <label htmlFor="instagram">{tset.fieldInstagram}</label>
                <input id="instagram" name="instagram" className="ad-input" defaultValue={s.contacts.instagram} />
              </div>
              <div className="ad-field">
                <label htmlFor="email">{tset.fieldEmail}</label>
                <input id="email" name="email" type="email" className="ad-input" defaultValue={s.contacts.email} />
              </div>
              <div className="ad-field">
                <label htmlFor="address">{tset.fieldAddress}</label>
                <input id="address" name="address" className="ad-input" defaultValue={s.contacts.address} />
              </div>
              <div className="ad-field">
                <label htmlFor="mapsUrl">{tset.fieldMapsUrl}</label>
                <input id="mapsUrl" name="mapsUrl" className="ad-input" defaultValue={s.contacts.mapsUrl} />
              </div>
              <div className="ad-field">
                <label htmlFor="reviewsGoogleUrl">{tset.fieldReviewsGoogleUrl}</label>
                <input id="reviewsGoogleUrl" name="reviewsGoogleUrl" className="ad-input" defaultValue={s.reviewsGoogleUrl} />
              </div>
            </div>
          </div>

          <div className="ad-card">
            <div className="ad-card-title">{tset.cardOpeningHours}</div>
            <OpeningHoursEditor initial={s.openingHours} locale={locale} />
          </div>

          <div className="ad-form-actions">
            <SubmitButton locale={locale}>{tset.submit}</SubmitButton>
          </div>
        </form>
      </div>
    </>
  );
}
