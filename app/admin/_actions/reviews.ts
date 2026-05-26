'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getStore } from '@/lib/store';
import type { Review } from '@/lib/types';
import { bool, num, nextSortOrder, str, uniqueId, revalidatePublicSite } from '../_components/helpers';
import { assertSession } from '../_components/session';

function revalidateAll() {
  revalidatePublicSite();
  revalidatePath('/admin/reviews');
}

function readForm(fd: FormData): Omit<Review, 'id'> {
  const rating = Math.min(5, Math.max(1, num(fd, 'rating', 5)));
  const source = str(fd, 'source') === 'manual' ? 'manual' : 'google';
  return {
    author: str(fd, 'author'),
    rating,
    textIt: str(fd, 'textIt'),
    textEn: str(fd, 'textEn'),
    source,
    date: str(fd, 'date'),
    avatarUrl: str(fd, 'avatarUrl') || undefined,
    published: bool(fd, 'published'),
    sortOrder: num(fd, 'sortOrder', 0),
  };
}

export async function createReview(fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const reviews = await store.getReviews();
  const data = readForm(fd);
  const id = uniqueId(`rev-${data.author}`, reviews.map((r) => r.id));
  const review: Review = { id, ...data, sortOrder: data.sortOrder || nextSortOrder(reviews) };
  await store.saveReviews([...reviews, review]);
  revalidateAll();
  redirect('/admin/reviews');
}

export async function updateReview(id: string, fd: FormData): Promise<void> {
  await assertSession();
  const store = getStore();
  const reviews = await store.getReviews();
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('not_found');
  reviews[idx] = { ...reviews[idx], ...readForm(fd), id };
  await store.saveReviews(reviews);
  revalidateAll();
  redirect('/admin/reviews');
}

export async function deleteReview(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const reviews = await store.getReviews();
  await store.saveReviews(reviews.filter((r) => r.id !== id));
  revalidateAll();
  redirect('/admin/reviews');
}

export async function toggleReviewPublished(fd: FormData): Promise<void> {
  await assertSession();
  const id = str(fd, 'id');
  const store = getStore();
  const reviews = await store.getReviews();
  const idx = reviews.findIndex((r) => r.id === id);
  if (idx !== -1) {
    reviews[idx] = { ...reviews[idx], published: !reviews[idx].published };
    await store.saveReviews(reviews);
    revalidateAll();
  }
  redirect('/admin/reviews');
}
