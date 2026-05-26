'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getStore } from '@/lib/store';
import type { Barber, WorkingHour } from '@/lib/types';
import { assertSession } from '../_components/session';
import { bool, num, slugify, str, uniqueId, nextSortOrder, revalidatePublicSite } from '../_components/helpers';

function revalidateAll() {
  // La landing pubblica è SSG (/[locale]) e legge getStore() → rigenerala dopo le modifiche.
  revalidatePublicSite();
  revalidatePath('/admin/barbers');
}

function parseWorkingHours(raw: string): WorkingHour[] {
  try {
    const arr = JSON.parse(raw || '[]');
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(
        (h) =>
          h &&
          typeof h.weekday === 'number' &&
          typeof h.start === 'string' &&
          typeof h.end === 'string' &&
          h.start &&
          h.end
      )
      .map((h) => ({ weekday: h.weekday, start: h.start, end: h.end }));
  } catch {
    return [];
  }
}

function readForm(fd: FormData): Omit<Barber, 'id'> {
  const name = str(fd, 'name');
  const slugInput = str(fd, 'slug');
  return {
    name,
    slug: slugify(slugInput || name),
    specializationIt: str(fd, 'specializationIt'),
    specializationEn: str(fd, 'specializationEn'),
    bioIt: str(fd, 'bioIt'),
    bioEn: str(fd, 'bioEn'),
    photoUrl: str(fd, 'photoUrl'),
    googleCalendarId: str(fd, 'googleCalendarId'),
    calendarConnected: bool(fd, 'calendarConnected'),
    workingHours: parseWorkingHours(str(fd, 'workingHours')),
    active: bool(fd, 'active'),
    sortOrder: num(fd, 'sortOrder', 0),
  };
}

export async function createBarber(fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const barbers = await store.getBarbers();
  const data = readForm(fd);
  const id = uniqueId(data.slug || data.name, barbers.map((b) => b.id));
  const barber: Barber = {
    id,
    ...data,
    sortOrder: data.sortOrder || nextSortOrder(barbers),
  };
  await store.saveBarbers([...barbers, barber]);
  revalidateAll();
  redirect('/admin/barbers');
}

export async function updateBarber(id: string, fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const barbers = await store.getBarbers();
  const idx = barbers.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('not_found');
  const data = readForm(fd);
  barbers[idx] = { ...barbers[idx], ...data, id };
  await store.saveBarbers(barbers);
  revalidateAll();
  redirect('/admin/barbers');
}

export async function deleteBarber(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const barbers = await store.getBarbers();
  await store.saveBarbers(barbers.filter((b) => b.id !== id));
  revalidateAll();
  redirect('/admin/barbers');
}

export async function toggleBarberActive(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const barbers = await store.getBarbers();
  const idx = barbers.findIndex((b) => b.id === id);
  if (idx !== -1) {
    barbers[idx] = { ...barbers[idx], active: !barbers[idx].active };
    await store.saveBarbers(barbers);
    revalidateAll();
  }
  redirect('/admin/barbers');
}
