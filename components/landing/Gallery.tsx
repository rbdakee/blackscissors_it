import { getTranslations } from 'next-intl/server';
import { getStore } from '@/lib/store';

// WP-D: секция «Lavori» (порт index.html 730-753).
// Асимметричная сетка 9 плиток g1..g9 — те же изображения и теги, что в прототипе.
// Классы g1..g9 сохранены точно (от них зависит десктоп-раскладка и мобильные
// правила). Ghost-кнопка ведёт на Instagram из settings.contacts.instagram.

// Изображения и порядок плиток — статичный контракт с прототипом.
const TILES = [
  { cls: 'g1', src: '/assets/work_1.jpeg', key: 'g1' },
  { cls: 'g2', src: '/assets/vibe_5.jpeg', key: 'g2' },
  { cls: 'g3', src: '/assets/work_3.jpeg', key: 'g3' },
  { cls: 'g4', src: '/assets/work_4.jpeg', key: 'g4' },
  { cls: 'g5', src: '/assets/work_5.jpeg', key: 'g5' },
  { cls: 'g6', src: '/assets/work_2.jpeg', key: 'g6' },
  { cls: 'g7', src: '/assets/vibe_3.jpeg', key: 'g7' },
  { cls: 'g8', src: '/assets/vibe_1.jpeg', key: 'g8' },
  { cls: 'g9', src: '/assets/vibe_4.jpeg', key: 'g9' },
] as const;

// Хэндл (@name) или URL → абсолютный URL профиля Instagram.
function instagramUrl(raw: string): string {
  const v = (raw || '').trim();
  if (!v) return 'https://instagram.com/';
  if (/^https?:\/\//i.test(v)) return v;
  return `https://instagram.com/${v.replace(/^@/, '')}`;
}

export async function Gallery() {
  const t = await getTranslations('gallery');
  const settings = await getStore().getSettings();
  const igHref = instagramUrl(settings.contacts.instagram);

  return (
    <section id="gallery" className="gallery">
      <div className="wrap">
        <div className="section-head">
          <div>
            <div className="section-num">{t('num')}</div>
            <h2 className="display section-title" style={{ marginTop: 18 }}>
              {t('title')}
            </h2>
          </div>
          <a
            href={igHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost btn-small"
          >
            {t('instagram')}
          </a>
        </div>

        <div className="gallery-grid">
          {TILES.map((tile) => (
            <div key={tile.key} className={`gtile ${tile.cls}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={tile.src} alt={t(`tiles.${tile.key}.alt`)} />
              <span className="tag">{t(`tiles.${tile.key}.tag`)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
