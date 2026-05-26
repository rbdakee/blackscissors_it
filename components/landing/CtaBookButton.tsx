'use client';

import { useBooking } from '@/components/booking/BookingProvider';

// Кнопка записи для CTA-полосы (WP-E). Клиентский потомок серверного CtaStrip.
export function CtaBookButton({ label }: { label: string }) {
  const { openBooking } = useBooking();

  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={() => openBooking()}
      style={{ padding: '20px 36px', fontSize: 14 }}
    >
      {label}
    </button>
  );
}
