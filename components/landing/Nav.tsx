'use client';

import { useTranslations } from 'next-intl';
import { useBooking } from '@/components/booking/BookingProvider';

// Навигация. WP-B: добавить бургер-меню (≤1024px) и переключатель языка.
export function Nav() {
  const t = useTranslations('common');
  const { openBooking } = useBooking();

  return (
    <nav className="nav">
      <div className="wrap">
        <a href="#" className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-cream.png" alt="Black Scissors" />
          <span className="brand-text">
            <span className="name">{t('brandName')}</span>
            <span className="sub">{t('tagline')}</span>
          </span>
        </a>
        <div className="nav-links">
          <a href="#about">{t('menu.about')}</a>
          <a href="#services">{t('menu.services')}</a>
          <a href="#team">{t('menu.team')}</a>
          <a href="#gallery">{t('menu.gallery')}</a>
          <a href="#reviews">{t('menu.reviews')}</a>
          <a href="#location">{t('menu.location')}</a>
          <button
            className="btn btn-primary btn-small cta-nav"
            onClick={() => openBooking()}
          >
            {t('bookCta')} →
          </button>
        </div>
      </div>
    </nav>
  );
}
