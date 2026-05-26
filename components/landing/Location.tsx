import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';
import { getStore } from '@/lib/store';

// tel:-ссылка из телефона: оставляем + и цифры.
function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

// WhatsApp wa.me требует номер без + и без пробелов.
function whatsappHref(whatsapp: string, phone: string): string {
  const raw = whatsapp || phone;
  return `https://wa.me/${raw.replace(/[^\d]/g, '')}`;
}

// Instagram-хэндл → URL профиля.
function instagramHref(handle: string): string {
  return `https://instagram.com/${handle.replace(/^@/, '')}`;
}

// Локация (WP-E): карта + адрес/часы/контакты из settings.
export async function Location() {
  const t = await getTranslations('location');

  const settings = await getStore().getSettings();
  const { contacts, openingHours } = settings;

  const days = t.raw('days') as string[];
  // Порядок показа: Пн→Вс (weekday 1..6, затем 0).
  const order = [1, 2, 3, 4, 5, 6, 0];
  const byWeekday = new Map(openingHours.map((h) => [h.weekday, h]));

  // Адрес из settings разбиваем по запятым на отдельные строки.
  const addressLines = contacts.address.split(',').map((line) => line.trim()).filter(Boolean);

  return (
    <section id="location" className="services">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-num">{t('sectionNum')}</div>
            <h2 className="display section-title" style={{ marginTop: 18 }}>
              {t.rich('title', {
                red: (c) => <span className="red">{c}</span>,
              })}
            </h2>
          </div>
          <a
            href={contacts.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-small"
          >
            {t('openMaps')}
          </a>
        </div>

        <div className="location-grid">
          <div className="map-wrap">
            <iframe
              src="https://www.openstreetmap.org/export/embed.html?bbox=8.892%2C45.609%2C8.918%2C45.625&layer=mapnik&marker=45.617%2C8.905"
              loading="lazy"
              title={t('mapTitle')}
            ></iframe>
            <div className="map-pin">
              <div className="dot"></div>
              <div className="stick"></div>
            </div>
          </div>
          <div className="info-block">
            <div className="info-card">
              <h4>{t('addressTitle')}</h4>
              <p>
                {addressLines.map((line, i) => (
                  <Fragment key={i}>
                    {line}
                    <br />
                  </Fragment>
                ))}
                <span style={{ color: 'var(--red-bright)' }}>{contacts.phone}</span>
              </p>
            </div>
            <div className="info-card">
              <h4>{t('hoursTitle')}</h4>
              <dl className="hours">
                {order.map((weekday) => {
                  const h = byWeekday.get(weekday);
                  const isClosed = !h || h.closed;
                  return (
                    <Fragment key={weekday}>
                      <dt>{days[weekday]}</dt>
                      {isClosed ? (
                        <dd className="closed">{t('closed')}</dd>
                      ) : (
                        <dd>
                          {h!.start} — {h!.end}
                        </dd>
                      )}
                    </Fragment>
                  );
                })}
              </dl>
            </div>
            <div className="info-card">
              <h4>{t('contactsTitle')}</h4>
              <p style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <a href={telHref(contacts.phone)} style={{ color: 'var(--cream)' }}>
                  📞  {contacts.phone}
                </a>
                <a
                  href={whatsappHref(contacts.whatsapp, contacts.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--cream)' }}
                >
                  💬  {t('whatsapp')}
                </a>
                <a
                  href={instagramHref(contacts.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--cream)' }}
                >
                  📷  {contacts.instagram}
                </a>
                <a href={`mailto:${contacts.email}`} style={{ color: 'var(--cream)' }}>
                  ✉  {contacts.email}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
