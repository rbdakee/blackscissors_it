import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import { SESSION_COOKIE, verifySession } from './lib/auth';

// ─────────────────────────────────────────────────────────────────────────────
// Middleware unico (WP-I). Due responsabilità:
//   1. Protezione admin: /admin/* (tranne /admin/login) e /api/admin/* (tranne
//      /api/admin/login) richiedono una sessione valida (cookie bs_admin_session).
//      Senza sessione → redirect a /admin/login (browser) o 401 JSON (API admin).
//   2. Tutto il resto → next-intl routing invariato (/, /it, /en, …).
//   Le API pubbliche (/api/availability, /api/bookings*) NON passano dal matcher
//   e restano libere e non autenticate.
// jose usa solo Web Crypto → compatibile col runtime Edge.
// ─────────────────────────────────────────────────────────────────────────────

const intlMiddleware = createMiddleware(routing);

function isAdminApi(pathname: string): boolean {
  return pathname.startsWith('/api/admin');
}

function isAdminPage(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export default async function middleware(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // ── API admin ──────────────────────────────────────────────────────────────
  if (isAdminApi(pathname)) {
    // Login API è pubblico (imposta la sessione).
    if (pathname === '/api/admin/login') return NextResponse.next();
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    }
    return NextResponse.next();
  }

  // ── Pagine admin ─────────────────────────────────────────────────────────────
  if (isAdminPage(pathname)) {
    // La pagina di login è accessibile senza sessione.
    if (pathname === '/admin/login') return NextResponse.next();
    const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      // ?from per tornare alla pagina richiesta dopo il login.
      if (pathname !== '/admin') url.searchParams.set('from', pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // ── Sito pubblico → next-intl ────────────────────────────────────────────────
  return intlMiddleware(request);
}

export const config = {
  // Copre SIA i percorsi localizzati del sito pubblico SIA le zone admin.
  // Escludiamo solo gli interni di Next, i file con estensione e le API pubbliche
  // (api che NON sono /api/admin restano fuori dal matcher).
  matcher: [
    // sito pubblico (next-intl) — esclude api, _next, _vercel e file statici
    '/((?!api|_next|_vercel|.*\\..*).*)',
    // zone admin protette
    '/admin/:path*',
    '/api/admin/:path*',
  ],
};
