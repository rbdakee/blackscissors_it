import { NextResponse, type NextRequest } from 'next/server';
import { freebusy } from '@/lib/google-calendar';

// POST /api/admin/verify-calendar { calendarId } — test freebusy (docs/03 §4).
// Protetto dal middleware (richiede sessione). In mock (no GOOGLE_SA_*) la chiamata
// non lancia → esito OK; in prod un freebusy fallito (accesso non concesso / id errato)
// lancia → esito errore con suggerimento.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  let calendarId = '';
  try {
    const body = await request.json();
    calendarId = String(body.calendarId || '').trim();
  } catch {
    return NextResponse.json({ ok: false, message: 'Richiesta non valida.' }, { status: 400 });
  }

  if (!calendarId) {
    return NextResponse.json({ ok: false, message: 'Calendar ID mancante.' }, { status: 400 });
  }

  const isMock = !process.env.GOOGLE_SA_CLIENT_EMAIL || !process.env.GOOGLE_SA_PRIVATE_KEY;
  const now = new Date();
  const fromISO = now.toISOString();
  const toISO = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();

  try {
    await freebusy(calendarId, fromISO, toISO);
    return NextResponse.json({
      ok: true,
      message: isMock
        ? 'Accesso verificato (modalità sviluppo / mock).'
        : 'Accesso al calendario verificato con successo.',
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message:
          'Verifica non riuscita: assicurati di aver condiviso il calendario con il service account (permesso «Modifica eventi») e che il Calendar ID sia corretto.',
      },
      { status: 200 }
    );
  }
}
