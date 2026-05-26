'use client';

import { useBooking } from '@/components/booking/BookingProvider';
import type { KeyboardEvent } from 'react';

// WP-D: клиентский ребёнок Services. Получает уже локализованные строки пропсами
// (данные читаются в серверном Services через getStore) и по клику открывает
// модалку записи с предвыбранной услугой. Рендерит a.menu-item 1:1 с прототипом;
// role="button" + onKeyDown делают строку доступной с клавиатуры (Enter/Space).
export function ServiceRow({
  slug,
  name,
  desc,
  duration,
  price,
  ariaLabel,
}: {
  slug: string;
  name: string;
  desc: string;
  duration: string;
  price: string;
  ariaLabel: string;
}) {
  const { openBooking } = useBooking();

  const open = () => openBooking(slug);
  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  };

  return (
    <a
      role="button"
      tabIndex={0}
      className="menu-item"
      aria-label={ariaLabel}
      onClick={open}
      onKeyDown={onKeyDown}
    >
      <div>
        <div className="name">{name}</div>
        <div className="desc">{desc}</div>
      </div>
      <div className="price">
        <span className="dur">{duration}</span> · {price}
      </div>
    </a>
  );
}
