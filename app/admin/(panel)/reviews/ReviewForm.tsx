import Link from 'next/link';
import type { Review } from '@/lib/types';
import { SubmitButton } from '../../_components/FormButtons';
import { getAdminDict, type AdminLocale } from '../../_i18n/dict';

export function ReviewForm({
  action,
  review,
  locale,
}: {
  action: (fd: FormData) => void | Promise<void>;
  review?: Review;
  locale: AdminLocale;
}) {
  const r = review;
  const t = getAdminDict(locale).reviews;
  return (
    <div className="ad-content">
      <Link href="/admin/reviews" className="ad-back">
        {t.back}
      </Link>

      <form action={action} className="ad-form">
        <div className="ad-card">
          <div className="ad-card-title">{t.cardReview}</div>
          <div className="ad-grid-2">
            <div className="ad-field">
              <label htmlFor="author">{t.fieldAuthor}</label>
              <input id="author" name="author" className="ad-input" defaultValue={r?.author} required />
            </div>
            <div className="ad-field">
              <label htmlFor="rating">{t.fieldRating}</label>
              <select id="rating" name="rating" className="ad-select" defaultValue={String(r?.rating ?? 5)}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} {'★'.repeat(n)}
                  </option>
                ))}
              </select>
            </div>
            <div className="ad-field">
              <label htmlFor="source">{t.fieldSource}</label>
              <select id="source" name="source" className="ad-select" defaultValue={r?.source ?? 'google'}>
                <option value="google">{t.sourceGoogle}</option>
                <option value="manual">{t.sourceManual}</option>
              </select>
            </div>
            <div className="ad-field">
              <label htmlFor="date">{t.fieldDate}</label>
              <input
                id="date"
                name="date"
                className="ad-input"
                defaultValue={r?.date}
                placeholder={t.datePlaceholder}
              />
            </div>
            <div className="ad-field">
              <label htmlFor="textIt">{t.fieldTextIt}</label>
              <textarea id="textIt" name="textIt" className="ad-textarea" defaultValue={r?.textIt} required />
            </div>
            <div className="ad-field">
              <label htmlFor="textEn">{t.fieldTextEn}</label>
              <textarea id="textEn" name="textEn" className="ad-textarea" defaultValue={r?.textEn} />
            </div>
            <div className="ad-field">
              <label htmlFor="avatarUrl">{t.fieldAvatarUrl}</label>
              <input id="avatarUrl" name="avatarUrl" className="ad-input" defaultValue={r?.avatarUrl} />
            </div>
            <div className="ad-field">
              <label htmlFor="sortOrder">{t.fieldSortOrder}</label>
              <input
                id="sortOrder"
                name="sortOrder"
                type="number"
                className="ad-input"
                defaultValue={r?.sortOrder ?? ''}
              />
            </div>
          </div>
          <div className="ad-field" style={{ marginTop: 16 }}>
            <label className="ad-check">
              <input type="checkbox" name="published" defaultChecked={r ? r.published : true} />
              {t.publishedCheckbox}
            </label>
          </div>
        </div>

        <div className="ad-form-actions">
          <SubmitButton locale={locale}>{r ? t.submitUpdate : t.submitCreate}</SubmitButton>
          <Link href="/admin/reviews" className="ad-btn ad-btn-ghost">
            {getAdminDict(locale).common.cancel}
          </Link>
        </div>
      </form>
    </div>
  );
}
