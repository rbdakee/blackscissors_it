import { getLocale, getTranslations } from 'next-intl/server';
import { getStore } from '@/lib/store';
import type { Review } from '@/lib/types';

// Инициалы из имени автора: "Alessandro D." → "AD".
function initials(author: string): string {
  return author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

// Строка из ★ по рейтингу (1..5), разделённых пробелами — как в прототипе.
function stars(rating: number): string {
  return Array.from({ length: Math.max(0, Math.min(5, Math.round(rating))) }, () => '★').join(' ');
}

// "2026-03" → "Mar 2026" с локализованным месяцем из i18n.
function dateLabel(date: string, months: string[]): string {
  const [year, month] = date.split('-');
  const idx = Number(month) - 1;
  const name = months[idx] ?? month;
  return `${name} ${year}`;
}

// Отзывы (WP-E): рейтинг-карточка (computed average) + сетка отзывов из стора.
export async function Reviews() {
  const t = await getTranslations('reviews');
  const locale = await getLocale();

  const store = getStore();
  const [all, settings] = await Promise.all([store.getReviews(), store.getSettings()]);
  const reviews = all
    .filter((r) => r.published)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Агрегатный рейтинг: среднее по опубликованным отзывам, округление до 1 знака.
  const count = reviews.length;
  const average = count > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;
  const averageLabel = average.toFixed(1);

  const months = t.raw('months') as string[];

  const text = (r: Review) => (locale === 'it' ? r.textIt : r.textEn);
  const sourceLabel = (r: Review) =>
    r.source === 'google' ? t('sourceGoogle') : t('sourceManual');

  return (
    <section id="reviews">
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
        </div>

        <div className="reviews-top">
          <div className="rating-card">
            <div className="num">
              {averageLabel}
              <span className="of">{t('ratingOf')}</span>
            </div>
            <div className="stars">{stars(Math.round(average))}</div>
            <div className="meta">{t('ratingMeta', { count })}</div>
            <a
              href={settings.reviewsGoogleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-small"
            >
              {t('allReviews')}
            </a>
          </div>
          <div>
            <p
              className="body-lg"
              style={{
                fontFamily: "'Caveat', cursive",
                fontSize: 32,
                color: 'var(--cream)',
                lineHeight: 1.2,
                transform: 'rotate(-1deg)',
                display: 'inline-block',
              }}
            >
              {t('pullQuote')}
            </p>
            <p className="body" style={{ marginTop: 20 }}>
              {t('body')}
            </p>
          </div>
        </div>

        <div className="reviews-grid">
          {reviews.map((r) => (
            <article className="review" key={r.id}>
              <div className="stars">{stars(r.rating)}</div>
              <p>{text(r)}</p>
              <div className="who">
                <div className="av">{initials(r.author)}</div>
                <div>
                  <div className="nm">{r.author}</div>
                  <div className="when">
                    {sourceLabel(r)} · {dateLabel(r.date, months)}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
