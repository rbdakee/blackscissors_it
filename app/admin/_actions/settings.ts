'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getStore } from '@/lib/store';
import type { OpeningHour, Settings } from '@/lib/types';
import { num, str, revalidatePublicSite } from '../_components/helpers';
import { assertSession } from '../_components/session';

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];

function readOpeningHours(fd: FormData): OpeningHour[] {
  return WEEKDAYS.map((wd) => {
    const closed = fd.get(`oh_${wd}_closed`) === 'on';
    return {
      weekday: wd,
      closed,
      start: closed ? '' : str(fd, `oh_${wd}_start`),
      end: closed ? '' : str(fd, `oh_${wd}_end`),
    };
  });
}

export async function updateSettings(fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const current = await store.getSettings();

  const next: Settings = {
    leadTimeMin: num(fd, 'leadTimeMin', current.leadTimeMin),
    slotStepMin: num(fd, 'slotStepMin', current.slotStepMin),
    bufferMin: num(fd, 'bufferMin', current.bufferMin),
    maxAdvanceDays: num(fd, 'maxAdvanceDays', current.maxAdvanceDays),
    minCancelHours: num(fd, 'minCancelHours', current.minCancelHours),
    timezone: str(fd, 'timezone') || current.timezone,
    reviewsGoogleUrl: str(fd, 'reviewsGoogleUrl'),
    contacts: {
      phone: str(fd, 'phone'),
      whatsapp: str(fd, 'whatsapp'),
      instagram: str(fd, 'instagram'),
      email: str(fd, 'email'),
      address: str(fd, 'address'),
      mapsUrl: str(fd, 'mapsUrl'),
    },
    openingHours: readOpeningHours(fd),
  };

  await store.saveSettings(next);
  // La landing usa contatti/orari → rigenera.
  revalidatePublicSite();
  revalidatePath('/admin/settings');
  redirect('/admin/settings?saved=1');
}
