'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useBooking } from '@/components/booking/BookingProvider';

// Нижняя липкая кнопка записи на мобильном (см. .sticky-cta, display:block ≤880px).
// Appears only after the hero scrolls out of view (IntersectionObserver on header.hero).
export function StickyCta() {
  const t = useTranslations('common');
  const { openBooking } = useBooking();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.querySelector('header.hero');
    if (!hero) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: '0px' }
    );

    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`sticky-cta${visible ? ' is-visible' : ''}`}
      aria-hidden={!visible}
    >
      <button
        className="btn btn-primary"
        onClick={() => openBooking()}
        tabIndex={visible ? 0 : -1}
      >
        {t('bookCta')} →
      </button>
    </div>
  );
}
