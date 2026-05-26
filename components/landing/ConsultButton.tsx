'use client';

import { useBooking } from '@/components/booking/BookingProvider';

// WP-D: клиентский ребёнок Services. Кнопка консультации в .menu-foot —
// открывает модалку записи без предвыбора. Стили btn/btn-primary из globals.css.
export function ConsultButton({ label }: { label: string }) {
  const { openBooking } = useBooking();

  return (
    <button type="button" className="btn btn-primary" onClick={() => openBooking()}>
      {label}
    </button>
  );
}
