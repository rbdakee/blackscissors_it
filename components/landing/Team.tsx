import { getTranslations, getLocale } from 'next-intl/server';
import { getStore } from '@/lib/store';
import { TeamBookLink } from './TeamBookLink';

// WP-D: секция «Il team» (порт index.html 663-728).
// Серверный компонент: барберы из getStore(), фильтр active, сортировка по
// sortOrder. Номер карточки — порядковый индекс с ведущим нулём (01, 02, …).
// photoUrl пустой → плейсхолдер .ph как в прототипе. Клик «Prenota con X» →
// клиентский TeamBookLink → openBooking(null, slug).
export async function Team() {
  const t = await getTranslations('team');
  const locale = await getLocale();

  const barbers = (await getStore().getBarbers())
    .filter((b) => b.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section id="team">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-num">{t('num')}</div>
            <h2 className="display section-title" style={{ marginTop: 18 }}>
              {t('title')} <span className="red">{t('titleAccent')}</span>
            </h2>
          </div>
          <p className="body" style={{ maxWidth: 380, textAlign: 'right' }}>
            {t('intro')}
          </p>
        </div>

        <div className="team-grid">
          {barbers.map((b, i) => {
            const num = String(i + 1).padStart(2, '0');
            const role = locale === 'it' ? b.specializationIt : b.specializationEn;
            const specs = locale === 'it' ? b.bioIt : b.bioEn;
            const firstName = b.name.split(' ')[0];
            return (
              <article key={b.id} className="team-card">
                <div className="team-num">{num}</div>
                <div className="team-photo">
                  {b.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.photoUrl} alt={t('photoAlt', { name: b.name })} />
                  ) : (
                    <div className="ph">Ritratto · 600×800</div>
                  )}
                </div>
                <div className="team-info">
                  <div className="nm">{b.name}</div>
                  <div className="role">{role}</div>
                  <p className="specs">{specs}</p>
                  <TeamBookLink slug={b.slug} label={t('book', { name: firstName })} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
