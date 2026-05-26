import { getTranslations, getLocale } from 'next-intl/server';
import { getStore } from '@/lib/store';
import type { Service } from '@/lib/types';
import { ServiceRow } from './ServiceRow';
import { ConsultButton } from './ConsultButton';

// WP-D: секция «Servizi & prezzi» (порт index.html 541-661).
// Серверный компонент: услуги читаются из getStore() (файловая система), фильтр
// active, сортировка по sortOrder, разбивка на колонки uomo/donna. Клик по строке
// открывает запись через клиентский ServiceRow → openBooking(slug).

// durationMin → отображение как в прототипе: кратное 60 → "N h", иначе "N min".
function formatDuration(min: number): string {
  return min % 60 === 0 ? `${min / 60} h` : `${min} min`;
}

// priceFrom → "da €120" (it) / "from €120" (en); иначе "€25".
function formatPrice(s: Service, fromWord: string): string {
  return s.priceFrom ? `${fromWord} €${s.priceEur}` : `€${s.priceEur}`;
}

export async function Services() {
  const t = await getTranslations('services');
  const locale = await getLocale();

  const all = (await getStore().getServices())
    .filter((s) => s.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const uomo = all.filter((s) => s.category === 'uomo');
  const donna = all.filter((s) => s.category === 'donna');

  const renderItem = (s: Service) => {
    const name = locale === 'it' ? s.nameIt : s.nameEn;
    const desc = locale === 'it' ? s.descIt : s.descEn;
    return (
      <ServiceRow
        key={s.id}
        slug={s.slug}
        name={name}
        desc={desc}
        duration={formatDuration(s.durationMin)}
        price={formatPrice(s, t('priceFrom'))}
        ariaLabel={t('bookAria', { name })}
      />
    );
  };

  return (
    <section id="services" className="services">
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

        <div className="menu-grid">
          <div className="menu-col">
            <h3>{t('colUomo')}</h3>
            <p className="sub">{t('colUomoSub')}</p>
            {uomo.map(renderItem)}
          </div>

          <div className="menu-col">
            <h3>{t('colDonna')}</h3>
            <p className="sub">{t('colDonnaSub')}</p>
            {donna.map(renderItem)}
          </div>
        </div>

        <div className="menu-foot">
          <p>{t('footText')}</p>
          <ConsultButton label={t('footCta')} />
        </div>
      </div>
    </section>
  );
}
