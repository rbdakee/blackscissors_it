// ─────────────────────────────────────────────────────────────────────────────
// lib/validation.ts — серверные Zod-схемы для booking-эндпоинтов.
// WP-F имеет СВОЮ клиентскую схему; здесь — авторитетная серверная проверка.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from 'zod';

const isoDateTime = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'invalid_datetime' });

/** Тело POST /api/bookings (контракт §4.3). */
export const createBookingSchema = z.object({
  serviceId: z.string().min(1),
  // barberId: конкретный id, либо null/"any"/отсутствует = любой барбер.
  barberId: z.string().min(1).nullable().optional(),
  startAt: isoDateTime,
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  comment: z.string().trim().max(1000).optional().or(z.literal('')),
  consent: z.literal(true),
  locale: z.enum(['it', 'en']),
  // honeypot: реальные пользователи оставляют пустым; боты заполняют.
  company: z.string().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

/** Тело POST /api/bookings/manage (контракт §4.3). */
export const manageActionSchema = z.discriminatedUnion('action', [
  z.object({
    token: z.string().min(1),
    action: z.literal('cancel'),
  }),
  z.object({
    token: z.string().min(1),
    action: z.literal('reschedule'),
    startAt: isoDateTime,
  }),
]);

export type ManageActionInput = z.infer<typeof manageActionSchema>;

/** Query-параметры GET /api/availability. */
export const availabilityQuerySchema = z.object({
  serviceId: z.string().min(1),
  barberId: z.string().min(1).nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'invalid_date'),
});

export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;

/**
 * Нормализует zod-ошибку в плоский массив issues для JSON-ответа 422.
 * `field` = имя верхнеуровневого поля (path[0]) — клиентская модалка читает именно его
 * для inline-ошибок (ключи name|email|phone|comment|consent). `path` оставляем как
 * точечную строку для отладки.
 */
export function flattenIssues(
  err: z.ZodError,
): { path: string; field: string; message: string }[] {
  return err.issues.map((i) => ({
    path: i.path.join('.'),
    field: String(i.path[0] ?? ''),
    message: i.message,
  }));
}
