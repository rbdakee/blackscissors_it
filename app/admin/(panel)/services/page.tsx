import Link from 'next/link';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../_components/PageHeader';
import { DeleteButton } from '../../_components/FormButtons';
import { deleteService, toggleServiceActive } from '../../_actions/services';
import { getAdminT } from '../../_i18n/locale';

export const dynamic = 'force-dynamic';

export default async function ServicesPage() {
  const { locale, t } = await getAdminT();
  const ts = t.services;
  const store = getStore();
  const [services, barbers] = await Promise.all([store.getServices(), store.getBarbers()]);
  const sorted = [...services].sort((a, b) => a.sortOrder - b.sortOrder);
  const barberName = (id: string) => barbers.find((b) => b.id === id)?.name || id;

  return (
    <>
      <PageHeader
        title={ts.title}
        subtitle={ts.subtitle}
        actions={
          <Link href="/admin/services/new" className="ad-btn ad-btn-primary">
            {ts.newBtn}
          </Link>
        }
      />
      <div className="ad-content">
        {sorted.length === 0 ? (
          <div className="ad-empty">
            <div className="ad-empty-title">{ts.emptyTitle}</div>
            <p>{ts.emptyText}</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>#</th>
                  <th>{ts.colService}</th>
                  <th>{ts.colCategory}</th>
                  <th>{ts.colDuration}</th>
                  <th>{ts.colPrice}</th>
                  <th>{ts.colBarbers}</th>
                  <th>{t.common.status}</th>
                  <th style={{ textAlign: 'right' }}>{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.id}>
                    <td className="ad-cell-num">{s.sortOrder}</td>
                    <td>
                      <strong>{s.nameIt}</strong>
                      <div className="ad-cell-dim">{s.slug}</div>
                    </td>
                    <td>
                      <span className="ad-badge">{s.category}</span>
                    </td>
                    <td className="ad-cell-dim">{s.durationMin} {ts.durationUnit}</td>
                    <td className="ad-cell-num">
                      {s.priceFrom ? ts.priceFromPrefix : ''}€{s.priceEur}
                    </td>
                    <td className="ad-cell-dim">
                      {s.barberIds.length === 0 ? ts.allBarbers : s.barberIds.map(barberName).join(', ')}
                    </td>
                    <td>
                      <span className={s.active ? 'ad-badge ad-badge-on' : 'ad-badge ad-badge-off'}>
                        {s.active ? t.common.active : t.common.hidden}
                      </span>
                    </td>
                    <td>
                      <div className="ad-cell-actions" style={{ justifyContent: 'flex-end' }}>
                        <Link href={`/admin/services/${s.id}`} className="ad-btn ad-btn-ghost ad-btn-sm">
                          {t.common.edit}
                        </Link>
                        <form action={toggleServiceActive}>
                          <input type="hidden" name="id" value={s.id} />
                          <button type="submit" className="ad-btn ad-btn-ghost ad-btn-sm">
                            {s.active ? t.common.hide : t.common.activate}
                          </button>
                        </form>
                        <form action={deleteService}>
                          <input type="hidden" name="id" value={s.id} />
                          <DeleteButton locale={locale} confirmMessage={ts.confirmDelete(s.nameIt)} />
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
