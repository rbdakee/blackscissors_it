'use client';

import { useTransition } from 'react';
import { setAdminLocale } from '../_actions/locale';
import { ADMIN_LOCALES, getAdminDict, type AdminLocale } from '../_i18n/dict';

// Toggle lingua del pannello (IT / EN). Riprende il look del .lang pubblico ma con
// classi isolate .ad-lang (admin.css). Chiama la server action setAdminLocale che
// scrive il cookie e revalida l'albero /admin.
export function AdminLangSwitch({ locale }: { locale: AdminLocale }) {
  const [pending, startTransition] = useTransition();
  const t = getAdminDict(locale);

  return (
    <span className="ad-lang" role="group" aria-label={t.common.langLabel}>
      {ADMIN_LOCALES.map((l) => {
        const isActive = l === locale;
        return (
          <button
            key={l}
            type="button"
            className={isActive ? 'on' : undefined}
            aria-pressed={isActive}
            aria-label={l.toUpperCase()}
            disabled={pending || isActive}
            onClick={() => startTransition(() => setAdminLocale(l))}
          >
            {l.toUpperCase()}
          </button>
        );
      })}
    </span>
  );
}
