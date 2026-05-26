'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getStore } from '@/lib/store';
import type { Closure } from '@/lib/types';
import { str, uniqueId, revalidatePublicSite } from '../_components/helpers';
import { assertSession } from '../_components/session';

function revalidateAll() {
  // Le chiusure influenzano la disponibilità (non la landing), ma rigeneriamo
  // comunque per coerenza.
  revalidatePublicSite();
  revalidatePath('/admin/closures');
}

/** datetime-local ("YYYY-MM-DDTHH:mm") → ISO. Vuoto → ''. */
function toISO(v: string): string {
  if (!v) return '';
  const d = new Date(v);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}

function readForm(fd: FormData): Omit<Closure, 'id'> {
  const barberId = str(fd, 'barberId');
  return {
    barberId: barberId === '' ? null : barberId,
    start: toISO(str(fd, 'start')),
    end: toISO(str(fd, 'end')),
    reason: str(fd, 'reason') || undefined,
  };
}

export async function createClosure(fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const closures = await store.getClosures();
  const data = readForm(fd);
  const id = uniqueId(`closure-${data.start.slice(0, 10) || 'x'}`, closures.map((c) => c.id));
  await store.saveClosures([...closures, { id, ...data }]);
  revalidateAll();
  redirect('/admin/closures');
}

export async function updateClosure(id: string, fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const closures = await store.getClosures();
  const idx = closures.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('not_found');
  closures[idx] = { ...closures[idx], ...readForm(fd), id };
  await store.saveClosures(closures);
  revalidateAll();
  redirect('/admin/closures');
}

export async function deleteClosure(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const closures = await store.getClosures();
  await store.saveClosures(closures.filter((c) => c.id !== id));
  revalidateAll();
  redirect('/admin/closures');
}
