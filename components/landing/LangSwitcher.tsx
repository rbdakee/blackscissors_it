'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/navigation';

// Переключатель языка IT/EN для utility-строки (порт .lang из index.html).
// Сохраняет текущий путь, меняет только локаль. Активная локаль помечается классом `on`.
const LOCALES = ['it', 'en'] as const;

export function LangSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <span className="lang">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          className={l === locale ? 'on' : undefined}
          aria-pressed={l === locale}
          onClick={() => router.replace(pathname, { locale: l })}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </span>
  );
}
