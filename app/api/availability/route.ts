// GET /api/availability?serviceId=&barberId?=&date=YYYY-MM-DD
// → 200 { date, durationMin, slots: Slot[] }
// → 422 { error:'validation', issues }
import { NextRequest, NextResponse } from 'next/server';
import { computeAvailability } from '@/lib/availability';
import { availabilityQuerySchema, flattenIssues } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = availabilityQuerySchema.safeParse({
    serviceId: sp.get('serviceId') ?? undefined,
    barberId: sp.get('barberId') ?? undefined,
    date: sp.get('date') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'validation', issues: flattenIssues(parsed.error) },
      { status: 422 }
    );
  }

  try {
    const result = await computeAvailability({
      serviceId: parsed.data.serviceId,
      barberId: parsed.data.barberId ?? null,
      date: parsed.data.date,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown';
    if (
      message === 'service_not_found' ||
      message === 'barber_not_found' ||
      message === 'barber_unavailable'
    ) {
      return NextResponse.json(
        { error: 'validation', issues: [{ path: 'params', message }] },
        { status: 422 }
      );
    }
    console.error('[availability] error:', err);
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
