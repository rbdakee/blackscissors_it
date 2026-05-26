'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import type { Service, Barber } from '@/lib/types';

// ─────────────────────────────────────────────────────────────────────────────
// Каталог, который провайдер получает с сервера (через getStore() в page.tsx).
// Интеграция (orchestrator) правит page.tsx и передаёт сюда `catalog`.
// Делаем prop ОПЦИОНАЛЬНЫМ с безопасным пустым дефолтом — сборка зелёная до wiring.
// ─────────────────────────────────────────────────────────────────────────────

/** Часы салона/витрины: для дизейбла закрытых дней в день-стрипе. */
export interface BookingOpeningHour {
  weekday: number; // 0 = воскресенье … 6 = суббота (JS Date.getDay)
  start: string;
  end: string;
  closed: boolean;
}

/** Сфокусированные настройки, которые нужны модалке. */
export interface BookingSettings {
  slotStepMin: number;
  leadTimeMin: number;
  maxAdvanceDays: number;
  minCancelHours: number;
  timezone: string;
  openingHours: BookingOpeningHour[];
  contacts: { mapsUrl: string; address: string };
}

export interface BookingCatalog {
  services: Service[];
  barbers: Barber[];
  settings: BookingSettings;
}

const EMPTY_CATALOG: BookingCatalog = {
  services: [],
  barbers: [],
  settings: {
    slotStepMin: 30,
    leadTimeMin: 120,
    maxAdvanceDays: 21,
    minCancelHours: 24,
    timezone: 'Europe/Rome',
    openingHours: [],
    contacts: { mapsUrl: '', address: '' },
  },
};

interface BookingContextValue {
  open: boolean;
  /** Предвыбор: slug услуги (или null). */
  serviceSlug: string | null;
  /** Предвыбор: slug барбера (или null). */
  barberSlug: string | null;
  /** Каталог услуг/барберов/настроек (с сервера). */
  catalog: BookingCatalog;
  openBooking: (serviceSlug?: string | null, barberSlug?: string | null) => void;
  close: () => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking(): BookingContextValue {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBooking must be used within <BookingProvider>');
  return ctx;
}

export function BookingProvider({
  children,
  catalog = EMPTY_CATALOG,
}: {
  children: ReactNode;
  catalog?: BookingCatalog;
}) {
  const [open, setOpen] = useState(false);
  const [serviceSlug, setServiceSlug] = useState<string | null>(null);
  const [barberSlug, setBarberSlug] = useState<string | null>(null);

  const openBooking = useCallback(
    (svc: string | null = null, barber: string | null = null) => {
      setServiceSlug(svc ?? null);
      setBarberSlug(barber ?? null);
      setOpen(true);
    },
    [],
  );

  const close = useCallback(() => {
    setOpen(false);
    // preselect не сбрасываем здесь: модалка сбрасывает свой шаговый state на close,
    // а preselect перечитывается при следующем openBooking().
  }, []);

  return (
    <BookingContext.Provider
      value={{ open, serviceSlug, barberSlug, catalog, openBooking, close }}
    >
      {children}
    </BookingContext.Provider>
  );
}
