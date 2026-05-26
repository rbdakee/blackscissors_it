'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getStore } from '@/lib/store';
import type { Service } from '@/lib/types';
import { assertSession } from '../_components/session';
import { bool, num, nextSortOrder, slugify, str, strList, uniqueId, revalidatePublicSite } from '../_components/helpers';

function revalidateAll() {
  revalidatePublicSite();
  revalidatePath('/admin/services');
}

function readForm(fd: FormData): Omit<Service, 'id'> {
  const nameIt = str(fd, 'nameIt');
  const slugInput = str(fd, 'slug');
  const category = str(fd, 'category') === 'donna' ? 'donna' : 'uomo';
  return {
    slug: slugify(slugInput || nameIt),
    nameIt,
    nameEn: str(fd, 'nameEn'),
    descIt: str(fd, 'descIt'),
    descEn: str(fd, 'descEn'),
    durationMin: num(fd, 'durationMin', 30),
    priceEur: num(fd, 'priceEur', 0),
    priceFrom: bool(fd, 'priceFrom'),
    category,
    active: bool(fd, 'active'),
    sortOrder: num(fd, 'sortOrder', 0),
    barberIds: strList(fd, 'barberIds'),
  };
}

export async function createService(fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const services = await store.getServices();
  const data = readForm(fd);
  const id = uniqueId(data.slug || data.nameIt, services.map((s) => s.id));
  const service: Service = { id, ...data, sortOrder: data.sortOrder || nextSortOrder(services) };
  await store.saveServices([...services, service]);
  revalidateAll();
  redirect('/admin/services');
}

export async function updateService(id: string, fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const services = await store.getServices();
  const idx = services.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('not_found');
  services[idx] = { ...services[idx], ...readForm(fd), id };
  await store.saveServices(services);
  revalidateAll();
  redirect('/admin/services');
}

export async function deleteService(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const services = await store.getServices();
  await store.saveServices(services.filter((s) => s.id !== id));
  revalidateAll();
  redirect('/admin/services');
}

export async function toggleServiceActive(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const services = await store.getServices();
  const idx = services.findIndex((s) => s.id === id);
  if (idx !== -1) {
    services[idx] = { ...services[idx], active: !services[idx].active };
    await store.saveServices(services);
    revalidateAll();
  }
  redirect('/admin/services');
}
