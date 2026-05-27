import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const lastModified = new Date();

  const locales = ['it', 'en'] as const;

  return locales.map((locale) => ({
    url: `${siteUrl}/${locale}`,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority: locale === 'it' ? 1.0 : 0.9,
    alternates: {
      languages: {
        it: `${siteUrl}/it`,
        en: `${siteUrl}/en`,
      },
    },
  }));
}
