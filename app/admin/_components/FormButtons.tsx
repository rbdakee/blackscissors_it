'use client';

import { useFormStatus } from 'react-dom';
import { getAdminDict, DEFAULT_ADMIN_LOCALE, type AdminLocale } from '../_i18n/dict';

// Bottone di submit con stato pending (per <form action={serverAction}>).
export function SubmitButton({
  children,
  pendingLabel,
  className = 'ad-btn ad-btn-primary',
  locale = DEFAULT_ADMIN_LOCALE,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  locale?: AdminLocale;
}) {
  const { pending } = useFormStatus();
  const t = getAdminDict(locale).formButtons;
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingLabel || t.savingDefault : children}
    </button>
  );
}

// Bottone di eliminazione: chiede conferma prima di inviare il form di delete.
export function DeleteButton({
  label,
  confirmMessage,
  locale = DEFAULT_ADMIN_LOCALE,
}: {
  label?: string;
  confirmMessage?: string;
  locale?: AdminLocale;
}) {
  const { pending } = useFormStatus();
  const t = getAdminDict(locale).formButtons;
  return (
    <button
      type="submit"
      className="ad-btn ad-btn-danger ad-btn-sm"
      disabled={pending}
      onClick={(e) => {
        if (!confirm(confirmMessage || t.confirmDefault)) e.preventDefault();
      }}
    >
      {pending ? '…' : label || t.deleteDefault}
    </button>
  );
}
