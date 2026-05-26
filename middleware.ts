import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Локализуем всё, КРОМЕ: /api, /admin, внутренних путей Next и файлов с точкой.
  matcher: '/((?!api|admin|_next|_vercel|.*\\..*).*)',
};
