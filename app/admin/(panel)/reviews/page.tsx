import Link from 'next/link';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../_components/PageHeader';
import { DeleteButton } from '../../_components/FormButtons';
import { deleteReview, toggleReviewPublished } from '../../_actions/reviews';
import { getAdminT } from '../../_i18n/locale';

export const dynamic = 'force-dynamic';

function stars(n: number): string {
  return '★'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(Math.max(0, 5 - n));
}

export default async function ReviewsPage() {
  const { locale, t } = await getAdminT();
  const tr = t.reviews;
  const reviews = (await getStore().getReviews()).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <PageHeader
        title={tr.title}
        subtitle={tr.subtitle}
        actions={
          <Link href="/admin/reviews/new" className="ad-btn ad-btn-primary">
            {tr.newBtn}
          </Link>
        }
      />
      <div className="ad-content">
        {reviews.length === 0 ? (
          <div className="ad-empty">
            <div className="ad-empty-title">{tr.emptyTitle}</div>
            <p>{tr.emptyText}</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>{tr.colAuthor}</th>
                  <th>{tr.colRating}</th>
                  <th>{tr.colTextIt}</th>
                  <th>{tr.colSource}</th>
                  <th>{tr.colDate}</th>
                  <th>{t.common.status}</th>
                  <th style={{ textAlign: 'right' }}>{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td className="ad-cell-num">{r.sortOrder}</td>
                    <td>
                      <strong>{r.author}</strong>
                    </td>
                    <td style={{ color: 'var(--red-bright)', whiteSpace: 'nowrap' }}>
                      {stars(r.rating)}
                    </td>
                    <td className="ad-cell-dim" style={{ maxWidth: 320 }}>
                      {r.textIt.length > 90 ? r.textIt.slice(0, 90) + '…' : r.textIt}
                    </td>
                    <td>
                      <span className="ad-badge">{r.source}</span>
                    </td>
                    <td className="ad-cell-dim">{r.date}</td>
                    <td>
                      <span className={r.published ? 'ad-badge ad-badge-on' : 'ad-badge ad-badge-off'}>
                        {r.published ? tr.published : tr.draft}
                      </span>
                    </td>
                    <td>
                      <div className="ad-cell-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link href={`/admin/reviews/${r.id}`} className="ad-btn ad-btn-ghost ad-btn-sm">
                          {t.common.edit}
                        </Link>
                        <form action={toggleReviewPublished}>
                          <input type="hidden" name="id" value={r.id} />
                          <button type="submit" className="ad-btn ad-btn-ghost ad-btn-sm">
                            {r.published ? t.common.hide : tr.publish}
                          </button>
                        </form>
                        <form action={deleteReview}>
                          <input type="hidden" name="id" value={r.id} />
                          <DeleteButton locale={locale} confirmMessage={tr.confirmDelete(r.author)} />
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
