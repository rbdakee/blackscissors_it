'use client';

import { useTranslations } from 'next-intl';
import { useBooking } from '@/components/booking/BookingProvider';

export function Hero() {
  const t = useTranslations('hero');
  const { openBooking } = useBooking();

  return (
    <header className="hero">
      <div className="hero-bg" />
      <div className="neon-tag">{t('neonTag')}</div>
      <div className="wrap hero-inner">
        <div className="hero-eyebrow">
          <span className="line" />
          <span className="eyebrow">{t('eyebrow')}</span>
        </div>
        <h1 className="display">
          {t.rich('title', {
            red: (c) => <span className="red">{c}</span>,
            br: () => <br />,
          })}
        </h1>
        <div className="hero-script">
          {t.rich('script', {
            yr: (c) => <span className="yr">{c}</span>,
          })}
        </div>
        <p className="lead">{t('lead')}</p>
        <div className="hero-ctas">
          <a
            href="#"
            className="btn btn-primary"
            onClick={(e) => {
              e.preventDefault();
              openBooking();
            }}
          >
            <svg className="ic" viewBox="0 0 24 24">
              <rect x="3" y="5" width="18" height="16" rx="1" />
              <path d="M16 3v4M8 3v4M3 11h18" />
            </svg>
            {t('ctaPrimary')}
          </a>
          <a href="#services" className="btn btn-ghost">
            {t('ctaSecondary')}
          </a>
        </div>
        <div className="hero-meta">
          <div className="item">
            <div className="k">{t('meta.years')}</div>
            <div className="l">{t('meta.yearsLabel')}</div>
          </div>
          <div className="item">
            <div className="k">{t('meta.rating')}</div>
            <div className="l">{t('meta.ratingLabel')}</div>
          </div>
          <div className="item">
            <div className="k">{t('meta.masters')}</div>
            <div className="l">{t('meta.mastersLabel')}</div>
          </div>
          <div className="item">
            <div className="k">{t('meta.unisex')}</div>
            <div className="l">{t('meta.unisexLabel')}</div>
          </div>
        </div>
      </div>
      <div className="scroll-cue">{t('scroll')}</div>
    </header>
  );
}
