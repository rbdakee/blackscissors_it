'use client';

import { useTranslations } from 'next-intl';
import { useBooking } from '@/components/booking/BookingProvider';

// Нижняя липкая кнопка записи на мобильном (см. .sticky-cta, display:block ≤880px).
export function StickyCta() {
  const t = useTranslations('common');
  const { openBooking } = useBooking();

  return (
    <div className="sticky-cta">
      <button className="btn btn-primary" onClick={() => openBooking()}>
        {t('bookCta')} →
      </button>
    </div>
  );
}
