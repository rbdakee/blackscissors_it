import createNextIntlPlugin from 'next-intl/plugin';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const __dirname = dirname(fileURLToPath(import.meta.url));

// Content-Security-Policy is intentionally set as Report-Only so it cannot
// break the live site. Once you have verified zero violations in Vercel logs /
// browser console, rename the header to `Content-Security-Policy` to enforce it.
//
// HSTS only takes effect over HTTPS. Vercel serves all deployments over HTTPS,
// so the header will be active in production. It is a no-op on plain HTTP
// (local dev) and is intentionally safe to leave in for both environments.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Next.js hydration + dev HMR
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", // inline styles + Google Fonts CSS
  "font-src 'self' https://fonts.gstatic.com", // Google Fonts webfonts
  "img-src 'self' data: https:", // local assets + any https images
  "frame-src https://www.openstreetmap.org", // Location section OpenStreetMap embed
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the workspace root to THIS project. A stray package-lock.json in the
  // user's home dir otherwise makes Next infer the home folder as the root,
  // which breaks module tracing/resolution. See the multiple-lockfiles warning.
  outputFileTracingRoot: __dirname,

  // Принудительно положить эти директории в каждую serverless-функцию.
  // Next.js не трейсит файлы читаемые через readdirSync/readFileSync с динамическим
  // путём (process.cwd()-based) → ENOENT на Vercel.
  // - messages/**: next-intl loadMessages (см. i18n/request.ts)
  // - data/seed/**: lib/store.dev.ts fallback (страховка, плюс есть static imports)
  outputFileTracingIncludes: {
    '/**/*': ['./messages/**/*', './data/seed/**/*'],
  },

  // Remove the `X-Powered-By: Next.js` response header.
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // HSTS: only active over HTTPS (Vercel production). Safe to include in dev.
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          // Report-Only CSP: logs violations without blocking anything.
          // Flip to `Content-Security-Policy` after confirming zero violations in prod.
          {
            key: 'Content-Security-Policy-Report-Only',
            value: CSP,
          },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
