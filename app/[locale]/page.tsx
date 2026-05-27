import { setRequestLocale } from 'next-intl/server';
import { getStore } from '@/lib/store';
import { BookingProvider } from '@/components/booking/BookingProvider';
import type { BookingCatalog } from '@/components/booking/BookingProvider';
import { BookingModal } from '@/components/booking/BookingModal';
import { TopBar } from '@/components/landing/TopBar';
import { Nav } from '@/components/landing/Nav';
import { Hero } from '@/components/landing/Hero';
import { Marquee } from '@/components/landing/Marquee';
import { About } from '@/components/landing/About';
import { Signs } from '@/components/landing/Signs';
import { Services } from '@/components/landing/Services';
import { Team } from '@/components/landing/Team';
import { Gallery } from '@/components/landing/Gallery';
import { Reviews } from '@/components/landing/Reviews';
import { Location } from '@/components/landing/Location';
import { CtaStrip } from '@/components/landing/CtaStrip';
import { Footer } from '@/components/landing/Footer';
import { StickyCta } from '@/components/landing/StickyCta';

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const store = getStore();
  const [services, barbers, settings] = await Promise.all([
    store.getServices(),
    store.getBarbers(),
    store.getSettings(),
  ]);

  const catalog: BookingCatalog = {
    // Only active records are bookable (inactive services/barbers must never reach
    // the booking modal). Landing sections already filter active independently.
    services: services.filter((s) => s.active),
    barbers: barbers.filter((b) => b.active),
    settings: {
      slotStepMin: settings.slotStepMin,
      leadTimeMin: settings.leadTimeMin,
      maxAdvanceDays: settings.maxAdvanceDays,
      minCancelHours: settings.minCancelHours,
      timezone: settings.timezone,
      openingHours: settings.openingHours,
      contacts: { mapsUrl: settings.contacts.mapsUrl, address: settings.contacts.address },
    },
  };

  return (
    <BookingProvider catalog={catalog}>
      <TopBar />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <About />
        <Signs />
        <Services />
        <Team />
        <Gallery />
        <Reviews />
        <Location />
        <CtaStrip />
      </main>
      <Footer />
      <StickyCta />
      <BookingModal />
    </BookingProvider>
  );
}
