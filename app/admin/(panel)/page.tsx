import { getStore } from '@/lib/store';
import { listSiteEvents } from '@/lib/google-calendar';
import type { Booking } from '@/lib/types';
import { PageHeader } from '../_components/PageHeader';
import { getAdminT } from '../_i18n/locale';

export const dynamic = 'force-dynamic'; // legge calendari live → mai pre-renderizzata

function fmtRome(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'it-IT', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Rome',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default async function DashboardPage() {
  const { locale, t } = await getAdminT();
  const td = t.dashboard;
  const store = getStore();
  const [barbers, services] = await Promise.all([store.getBarbers(), store.getServices()]);

  const now = new Date();
  const nowISO = now.toISOString();
  const horizon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  const activeBarbers = barbers.filter((b) => b.active);
  // Одна сломанная привязка к Google-календарю не должна валить всю админку.
  // Логируем и возвращаем [] для проблемного мастера.
  const lists = await Promise.all(
    activeBarbers.map(async (b) => {
      if (!b.googleCalendarId) return [];
      try {
        return await listSiteEvents(b.googleCalendarId, nowISO, horizon);
      } catch (err) {
        console.error(`[admin dashboard] listSiteEvents failed for barber=${b.id} calendar=${b.googleCalendarId}:`, err);
        return [];
      }
    })
  );

  const bookings: Booking[] = lists
    .flat()
    .filter((bk) => bk.status === 'confirmed' && new Date(bk.startAt) >= now)
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  const barberName = (id: string) => barbers.find((b) => b.id === id)?.name || id;
  const serviceName = (id: string) => services.find((s) => s.id === id)?.nameIt || id;

  const todayCount = bookings.filter((bk) => {
    const d = new Date(bk.startAt);
    return d.toDateString() === now.toDateString();
  }).length;

  return (
    <>
      <PageHeader
        title={td.title}
        subtitle={td.subtitle}
      />
      <div className="ad-content">
        <div className="ad-dash-meta">
          <div className="ad-dash-stat accent">
            <div className="k">{bookings.length}</div>
            <div className="l">{td.statBookings}</div>
          </div>
          <div className="ad-dash-stat">
            <div className="k">{todayCount}</div>
            <div className="l">{td.statToday}</div>
          </div>
          <div className="ad-dash-stat">
            <div className="k">{activeBarbers.length}</div>
            <div className="l">{td.statActiveBarbers}</div>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="ad-empty">
            <div className="ad-empty-title">{td.emptyTitle}</div>
            <p>{td.emptyText}</p>
          </div>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>{td.colWhen}</th>
                  <th>{td.colService}</th>
                  <th>{td.colBarber}</th>
                  <th>{td.colCustomer}</th>
                  <th>{td.colContacts}</th>
                  <th>{td.colNotes}</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((bk) => (
                  <tr key={bk.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtRome(bk.startAt, locale)}</td>
                    <td>{serviceName(bk.serviceId)}</td>
                    <td>{barberName(bk.barberId)}</td>
                    <td>{bk.customerName}</td>
                    <td className="ad-cell-dim">
                      <div>{bk.customerEmail}</div>
                      {bk.customerPhone && <div>{bk.customerPhone}</div>}
                    </td>
                    <td className="ad-cell-dim">{bk.comment || '—'}</td>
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
