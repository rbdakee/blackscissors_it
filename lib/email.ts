// ─────────────────────────────────────────────────────────────────────────────
// lib/email.ts — письма брони (docs/03 §5).
// PROD: если задан RESEND_API_KEY → шлём через `resend` (ленивый import).
// DEV (нет ключа): печатаем письмо в консоль (с manage-ссылкой) — ничего не шлём.
// КОНТРАКТ: ни одна функция не выбрасывает наружу — route не должен падать из-за писем.
// ─────────────────────────────────────────────────────────────────────────────

import type { Booking, Service, Barber, Settings, Locale } from './types';
import { buildBookingIcs } from './ics';

interface MailContext {
  booking: Booking;
  service: Service;
  barber: Barber;
  settings: Settings;
  manageUrl?: string;
  /** Новые start/end — для письма о переносе (если отличаются от booking). */
  previousStartAt?: string;
}

interface IcsAttachment {
  filename: string;
  content: string; // raw .ics text
  method: 'REQUEST' | 'CANCEL';
}

/**
 * Адрес отправителя для Resend. Если задан BOOKING_FROM_EMAIL — используем его
 * (требуется верифицированный домен в Resend для прода). Иначе fallback на
 * `onboarding@resend.dev` — Resend-овский тест-сендер, работает сразу, но шлёт
 * ТОЛЬКО на email-адрес, под которым ты регистрировался в Resend (test mode).
 */
function fromEmail(): string {
  return process.env.BOOKING_FROM_EMAIL || 'Black Scissors <onboarding@resend.dev>';
}

function adminEmail(settings: Settings): string {
  return process.env.ADMIN_NOTIFY_EMAIL || settings.contacts.email || '';
}

function fmtWhen(iso: string, tz: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function serviceName(s: Service, locale: Locale): string {
  return locale === 'it' ? s.nameIt : s.nameEn;
}

// ── Тексты писем ──────────────────────────────────────────────────────────────

interface RenderedMail {
  subject: string;
  text: string;
}

function customerConfirmation(ctx: MailContext): RenderedMail {
  const { booking, service, barber, settings, manageUrl } = ctx;
  const loc = booking.locale;
  const when = fmtWhen(booking.startAt, settings.timezone, loc);
  const svc = serviceName(service, loc);
  const addr = settings.contacts.address;
  if (loc === 'it') {
    return {
      subject: `Prenotazione confermata — Black Scissors`,
      text:
        `Ciao ${booking.customerName},\n\n` +
        `la tua prenotazione è confermata.\n\n` +
        `Servizio: ${svc}\nOperatore: ${barber.name}\nQuando: ${when}\nDove: ${addr}\n\n` +
        (manageUrl ? `Gestisci la prenotazione (annulla/sposta):\n${manageUrl}\n\n` : '') +
        `A presto,\nBlack Scissors`,
    };
  }
  return {
    subject: `Booking confirmed — Black Scissors`,
    text:
      `Hi ${booking.customerName},\n\n` +
      `your booking is confirmed.\n\n` +
      `Service: ${svc}\nBarber: ${barber.name}\nWhen: ${when}\nWhere: ${addr}\n\n` +
      (manageUrl ? `Manage your booking (cancel/reschedule):\n${manageUrl}\n\n` : '') +
      `See you soon,\nBlack Scissors`,
  };
}

function adminNotification(ctx: MailContext, kind: 'new' | 'cancel' | 'reschedule'): RenderedMail {
  const { booking, service, barber, settings } = ctx;
  const loc = booking.locale;
  const when = fmtWhen(booking.startAt, settings.timezone, loc);
  const svc = serviceName(service, loc);
  const label =
    kind === 'new' ? 'NUOVA prenotazione' : kind === 'cancel' ? 'ANNULLATA' : 'SPOSTATA';
  return {
    subject: `[Black Scissors] ${label} — ${barber.name} ${when}`,
    text:
      `${label}\n\n` +
      `Servizio: ${svc}\nOperatore: ${barber.name}\nQuando: ${when}\n` +
      (ctx.previousStartAt
        ? `Precedente: ${fmtWhen(ctx.previousStartAt, settings.timezone, loc)}\n`
        : '') +
      `Cliente: ${booking.customerName}\nEmail: ${booking.customerEmail}\n` +
      `Telefono: ${booking.customerPhone || '—'}\n` +
      `Commento: ${booking.comment || '—'}\n`,
  };
}

function customerCancellation(ctx: MailContext): RenderedMail {
  const { booking, service, barber, settings } = ctx;
  const loc = booking.locale;
  const when = fmtWhen(booking.startAt, settings.timezone, loc);
  const svc = serviceName(service, loc);
  if (loc === 'it') {
    return {
      subject: `Prenotazione annullata — Black Scissors`,
      text:
        `Ciao ${booking.customerName},\n\n` +
        `la tua prenotazione (${svc} con ${barber.name}, ${when}) è stata annullata.\n\n` +
        `Quando vuoi puoi prenotare di nuovo dal nostro sito.\n\nBlack Scissors`,
    };
  }
  return {
    subject: `Booking cancelled — Black Scissors`,
    text:
      `Hi ${booking.customerName},\n\n` +
      `your booking (${svc} with ${barber.name}, ${when}) has been cancelled.\n\n` +
      `You can book again any time on our website.\n\nBlack Scissors`,
  };
}

function customerReschedule(ctx: MailContext): RenderedMail {
  const { booking, service, barber, settings, manageUrl } = ctx;
  const loc = booking.locale;
  const when = fmtWhen(booking.startAt, settings.timezone, loc);
  const svc = serviceName(service, loc);
  if (loc === 'it') {
    return {
      subject: `Prenotazione spostata — Black Scissors`,
      text:
        `Ciao ${booking.customerName},\n\n` +
        `la tua prenotazione è stata spostata.\n\n` +
        `Servizio: ${svc}\nOperatore: ${barber.name}\nNuovo orario: ${when}\n\n` +
        (manageUrl ? `Gestisci la prenotazione:\n${manageUrl}\n\n` : '') +
        `A presto,\nBlack Scissors`,
    };
  }
  return {
    subject: `Booking rescheduled — Black Scissors`,
    text:
      `Hi ${booking.customerName},\n\n` +
      `your booking has been rescheduled.\n\n` +
      `Service: ${svc}\nBarber: ${barber.name}\nNew time: ${when}\n\n` +
      (manageUrl ? `Manage your booking:\n${manageUrl}\n\n` : '') +
      `See you soon,\nBlack Scissors`,
  };
}

// ── Доставка ────────────────────────────────────────────────────────────────

async function deliver(
  to: string,
  mail: RenderedMail,
  ics?: IcsAttachment,
): Promise<void> {
  if (!to) return;
  if (!process.env.RESEND_API_KEY) {
    // DEV: лог в консоль вместо отправки.
    console.log(
      `\n──────── EMAIL (dev, not sent) ────────\n` +
        `To:      ${to}\n` +
        `Subject: ${mail.subject}\n` +
        (ics ? `Attachment: ${ics.filename} (METHOD:${ics.method})\n` : '') +
        `\n${mail.text}\n` +
        `───────────────────────────────────────\n`
    );
    return;
  }
  const { Resend } = await import('resend');
  const resend = new Resend(process.env.RESEND_API_KEY);
  // Resend ожидает attachments[].content в base64 (строка) или Buffer.
  // Расширение .ics → Gmail / Apple Mail рендерят inline-карточку события с RSVP.
  const attachments = ics
    ? [
        {
          filename: ics.filename,
          content: Buffer.from(ics.content, 'utf8').toString('base64'),
        },
      ]
    : undefined;
  const { error } = await resend.emails.send({
    from: fromEmail(),
    to,
    subject: mail.subject,
    text: mail.text,
    ...(attachments ? { attachments } : {}),
  });
  if (error) {
    // Resend возвращает 4xx как { error } а не throw — пробрасываем чтобы видеть в логах.
    throw new Error(`Resend error: ${error.name || ''} ${error.message || JSON.stringify(error)}`);
  }
}

/** Обёртка: никогда не выбрасывает наружу (логирует ошибку и продолжает). */
async function safeDeliver(
  to: string,
  mail: RenderedMail,
  ics?: IcsAttachment,
): Promise<void> {
  try {
    await deliver(to, mail, ics);
  } catch (err) {
    console.error('[email] delivery failed (ignored):', err);
  }
}

// ── Публичный API ──────────────────────────────────────────────────────────

export async function sendBookingConfirmation(ctx: MailContext): Promise<void> {
  const ics: IcsAttachment = {
    filename: 'booking.ics',
    method: 'REQUEST',
    content: buildBookingIcs({ ...ctx, method: 'REQUEST', sequence: 0 }),
  };
  await Promise.all([
    safeDeliver(ctx.booking.customerEmail, customerConfirmation(ctx), ics),
    safeDeliver(adminEmail(ctx.settings), adminNotification(ctx, 'new')),
  ]);
}

export async function sendCancellation(ctx: MailContext): Promise<void> {
  const ics: IcsAttachment = {
    filename: 'booking-cancelled.ics',
    method: 'CANCEL',
    content: buildBookingIcs({ ...ctx, method: 'CANCEL', sequence: 1 }),
  };
  await Promise.all([
    safeDeliver(ctx.booking.customerEmail, customerCancellation(ctx), ics),
    safeDeliver(adminEmail(ctx.settings), adminNotification(ctx, 'cancel')),
  ]);
}

export async function sendReschedule(ctx: MailContext): Promise<void> {
  const ics: IcsAttachment = {
    filename: 'booking-updated.ics',
    method: 'REQUEST',
    content: buildBookingIcs({ ...ctx, method: 'REQUEST', sequence: 1 }),
  };
  await Promise.all([
    safeDeliver(ctx.booking.customerEmail, customerReschedule(ctx), ics),
    safeDeliver(adminEmail(ctx.settings), adminNotification(ctx, 'reschedule')),
  ]);
}
