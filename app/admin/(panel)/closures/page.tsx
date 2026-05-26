import Link from 'next/link';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../_components/PageHeader';
import { DeleteButton } from '../../_components/FormButtons';
import { deleteClosure } from '../../_actions/closures';
import { getAdminT } from '../../_i18n/locale';

export const dynamic = 'force-dynamic';

function fmt(iso: string, locale: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Rome',
  }).format(d);
}

export default async function ClosuresPage() {
  const { locale, t } = await getAdminT();
  const tc = t.closures;
  const store = getStore();
  const [closures, barbers] = await Promise.all([store.getClosures(), store.getBarbers()]);
  const sorted = [...closures].sort((a, b) => (a.start < b.start ? -1 : 1));
  const barberName = (id: string | null) =>
    id === null ? tc.wholeSalon : barbers.find((b) => b.id === id)?.name || id;

  return (
    <>
      <PageHeader
        title={tc.title}
        subtitle={tc.subtitle}
        actions={
          <Link href="/admin/closures/new" className="ad-btn ad-btn-primary">
            {tc.newBtn}
          </Link>
        }
      />
      <div className="ad-content">
        {sorted.length === 0 ? (
          <div className="ad-empty">
            <div className="ad-empty-title">{tc.emptyTitle}</div>
            <p>{tc.emptyText}</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>{tc.colScope}</th>
                  <th>{tc.colStart}</th>
                  <th>{tc.colEnd}</th>
                  <th>{tc.colReason}</th>
                  <th style={{ textAlign: 'right' }}>{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.barberId === null ? (
                        <span className="ad-badge ad-badge-red">{tc.wholeSalon}</span>
                      ) : (
                        <span className="ad-badge">{barberName(c.barberId)}</span>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmt(c.start, locale)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmt(c.end, locale)}</td>
                    <td className="ad-cell-dim">{c.reason || '—'}</td>
                    <td>
                      <div className="ad-cell-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link href={`/admin/closures/${c.id}`} className="ad-btn ad-btn-ghost ad-btn-sm">
                          {t.common.edit}
                        </Link>
                        <form action={deleteClosure}>
                          <input type="hidden" name="id" value={c.id} />
                          <DeleteButton locale={locale} confirmMessage={tc.confirmDelete} />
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
