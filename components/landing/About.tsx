import { getTranslations } from 'next-intl/server';

export async function About() {
  const t = await getTranslations('about');

  return (
    <section id="about">
      <div className="wrap">
        <div className="section-num">{t('sectionNum')}</div>
        <div className="about-grid" style={{ marginTop: 24 }}>
          <div className="about-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/vibe_5.jpeg" alt={t('photoAlt')} />
            <span className="badge">{t('badge')}</span>
            <div className="stamp">
              <div className="big">{t('stampBig')}</div>
              <div>{t('stampSince')}</div>
            </div>
          </div>
          <div className="about-text">
            <div className="eyebrow" style={{ marginBottom: 14 }}>
              {t('eyebrow')}
            </div>
            <h2 className="display section-title">
              {t.rich('title', {
                red: (c) => <span className="red">{c}</span>,
              })}
            </h2>
            <p className="body-lg" style={{ marginTop: 28 }}>
              {t('paragraph1')}
            </p>
            <p className="body">{t('paragraph2')}</p>
            <div className="usps">
              <div className="usp">
                <div className="ico">
                  <svg className="ic" viewBox="0 0 24 24">
                    <circle cx="6" cy="6" r="3" />
                    <circle cx="6" cy="18" r="3" />
                    <path d="M8 8l12 12M8 16L20 4" />
                  </svg>
                </div>
                <div>
                  <h4>{t('usps.unisex.title')}</h4>
                  <p>{t('usps.unisex.text')}</p>
                </div>
              </div>
              <div className="usp">
                <div className="ico">
                  <svg className="ic" viewBox="0 0 24 24">
                    <path d="M12 2v20M5 8l7-6 7 6M5 16l7 6 7-6" />
                  </svg>
                </div>
                <div>
                  <h4>{t('usps.experience.title')}</h4>
                  <p>{t('usps.experience.text')}</p>
                </div>
              </div>
              <div className="usp">
                <div className="ico">
                  <svg className="ic" viewBox="0 0 24 24">
                    <path d="M3 12h18M3 6h18M3 18h18" />
                  </svg>
                </div>
                <div>
                  <h4>{t('usps.products.title')}</h4>
                  <p>{t('usps.products.text')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
