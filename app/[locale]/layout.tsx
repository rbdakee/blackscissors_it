import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import '../globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const copy = {
  it: {
    title: 'Black Scissors — Parrucchiere unisex a Castellanza · dal 2008',
    description:
      'Salone unisex a Castellanza (VA) dal 2008. Tagli uomo, fade, barba, colore donna, balayage. Prenota online.',
    ogLocale: 'it_IT',
  },
  en: {
    title: 'Black Scissors — Unisex Hair Salon in Castellanza · Since 2008',
    description:
      'Unisex hair salon in Castellanza (VA), Italy, since 2008. Men\'s cuts, fades, beard, women\'s colour, balayage. Book online.',
    ogLocale: 'en_US',
  },
} as const;

type SupportedLocale = keyof typeof copy;

function isSupportedLocale(locale: string): locale is SupportedLocale {
  return locale in copy;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang: SupportedLocale = isSupportedLocale(locale) ? locale : 'it';
  const { title, description, ogLocale } = copy[lang];

  const localeUrl = `${siteUrl}/${lang}`;
  const ogImage = `${siteUrl}/assets/vibe_5.jpeg`;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s · Black Scissors`,
    },
    description,
    openGraph: {
      type: 'website',
      siteName: 'Black Scissors',
      title,
      description,
      url: localeUrl,
      locale: ogLocale,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: 'Black Scissors — Unisex Hair Salon',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    alternates: {
      canonical: localeUrl,
      languages: {
        it: '/it',
        en: '/en',
      },
    },
    icons: {
      icon: '/assets/logo-cream.png',
      shortcut: '/assets/logo-cream.png',
      apple: '/assets/logo-cream.png',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
      },
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=Bebas+Neue&family=Caveat:wght@500;700&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      {/* suppressHydrationWarning: browser extensions (ColorZilla, Grammarly, …)
          inject attributes like cz-shortcut-listen onto <body> before React
          hydrates, causing a benign attribute mismatch. This suppresses ONLY
          body's own attribute diff (one level), not the app's real hydration. */}
      <body suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
