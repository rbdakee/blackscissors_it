'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// Контекст записи: открыть модалку с опциональным предвыбором услуги/барбера.
// Реализация модалки и шагов — WP-F. Провайдер уже рабочий, чтобы Nav/Services/Team
// могли вызывать openBooking() ещё на этапе скелета.
interface BookingContextValue {
  open: boolean;
  serviceSlug: string | null;
  barberSlug: string | null;
  openBooking: (serviceSlug?: string | null, barberSlug?: string | null) => void;
  close: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within <BookingProvider>');
  return ctx;
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [serviceSlug, setServiceSlug] = useState<string | null>(null);
  const [barberSlug, setBarberSlug] = useState<string | null>(null);

  const openBooking = (svc: string | null = null, barber: string | null = null) => {
    setServiceSlug(svc);
    setBarberSlug(barber);
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <BookingContext.Provider value={{ open, serviceSlug, barberSlug, openBooking, close }}>
      {children}
    </BookingContext.Provider>
  );
}
