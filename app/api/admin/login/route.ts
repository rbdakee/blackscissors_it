import { NextResponse, type NextRequest } from 'next/server';
import { checkCredentials, createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';

// POST /api/admin/login — valida le credenziali, firma la sessione e imposta il cookie.
// Pubblico (escluso dal guard nel middleware). Dev: admin@local / blackscissors.
export async function POST(request: NextRequest) {
  let email = '';
  let password = '';
  const contentType = request.headers.get('content-type') || '';

  try {
    if (contentType.includes('application/json')) {
      const body = await request.json();
      email = String(body.email || '');
      password = String(body.password || '');
    } else {
      const form = await request.formData();
      email = String(form.get('email') || '');
      password = String(form.get('password') || '');
    }
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 });
  }

  if (!(await checkCredentials(email, password))) {
    return NextResponse.json({ error: 'invalid_credentials' }, { status: 401 });
  }

  const token = await createSession(email.trim().toLowerCase());
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
