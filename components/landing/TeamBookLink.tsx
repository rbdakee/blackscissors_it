'use client';

import { useBooking } from '@/components/booking/BookingProvider';
import type { KeyboardEvent } from 'react';

// WP-D: клиентский ребёнок Team. По клику открывает модалку записи с
// предвыбранным барбером. Рендерит a.book 1:1 с прототипом (CSS-селектор
// .team-info a.book требует именно <a>); role="button" + onKeyDown — доступность.
export function TeamBookLink({ slug, label }: { slug: string; label: string }) {
  const { openBooking } = useBooking();

  const open = () => openBooking(null, slug);
  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  return (
    <a role="button" tabIndex={0} className="book" onClick={open} onKeyDown={onKeyDown}>
      {label}
    </a>
  );
}
