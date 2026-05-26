import type { Metadata } from 'next';
import './admin.css';
import { getAdminLocale } from './_i18n/locale';

export const metadata: Metadata = {
  title: 'Black Scissors — Admin',
  robots: { index: false, follow: false },
};

// Layout standalone dell'admin: fuori da [locale], niente next-intl/NextIntlProvider.
// Definisce il proprio documento HTML (l'app pubblica ne ha uno separato sotto [locale]).
export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getAdminLocale();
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
      <body className="ad-body">{children}</body>
    </html>
  );
}
