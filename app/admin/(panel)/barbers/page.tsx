import Link from 'next/link';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../_components/PageHeader';
import { DeleteButton } from '../../_components/FormButtons';
import { deleteBarber, toggleBarberActive } from '../../_actions/barbers';
import { getAdminT } from '../../_i18n/locale';

export const dynamic = 'force-dynamic';

export default async function BarbersPage() {
  const { locale, t } = await getAdminT();
  const tb = t.barbers;
  const barbers = (await getStore().getBarbers()).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <PageHeader
        title={tb.title}
        subtitle={tb.subtitle}
        actions={
          <Link href="/admin/barbers/new" className="ad-btn ad-btn-primary">
            {tb.newBtn}
          </Link>
        }
      />
      <div className="ad-content">
        {barbers.length === 0 ? (
          <div className="ad-empty">
            <div className="ad-empty-title">{tb.emptyTitle}</div>
            <p>{tb.emptyText}</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>{tb.colName}</th>
                  <th>{tb.colSpecialization}</th>
                  <th>{tb.colCalendar}</th>
                  <th>{t.common.status}</th>
                  <th style={{ textAlign: 'right' }}>{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {barbers.map((b) => (
                  <tr key={b.id}>
                    <td className="ad-cell-num">{b.sortOrder}</td>
                    <td>
                      <strong>{b.name}</strong>
                      <div className="ad-cell-dim">{b.slug}</div>
                    </td>
                    <td className="ad-cell-dim">{b.specializationIt || '—'}</td>
                    <td>
                      {b.calendarConnected ? (
                        <span className="ad-badge ad-badge-on">
                          <span className="ad-dot ad-dot-on" /> {tb.calConnected}
                        </span>
                      ) : (
                        <span className="ad-badge ad-badge-off">
                          <span className="ad-dot ad-dot-off" /> {tb.calNotConnected}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={b.active ? 'ad-badge ad-badge-on' : 'ad-badge ad-badge-off'}>
                        {b.active ? t.common.active : t.common.hidden}
                      </span>
                    </td>
                    <td>
                      <div className="ad-cell-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link href={`/admin/barbers/${b.id}`} className="ad-btn ad-btn-ghost ad-btn-sm">
                          {t.common.edit}
                        </Link>
                        <form action={toggleBarberActive}>
                          <input type="hidden" name="id" value={b.id} />
                          <button type="submit" className="ad-btn ad-btn-ghost ad-btn-sm">
                            {b.active ? t.common.hide : t.common.activate}
                          </button>
                        </form>
                        <form action={deleteBarber}>
                          <input type="hidden" name="id" value={b.id} />
                          <DeleteButton locale={locale} confirmMessage={tb.confirmDelete(b.name)} />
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
