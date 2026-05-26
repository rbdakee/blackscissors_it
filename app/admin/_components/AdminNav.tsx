'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  IconDashboard,
  IconBarbers,
  IconServices,
  IconReviews,
  IconClosures,
  IconSettings,
} from './icons';
import { getAdminDict, type AdminLocale } from '../_i18n/dict';

export function AdminNav({ locale }: { locale: AdminLocale }) {
  const pathname = usePathname();
  const t = getAdminDict(locale);

  const items = [
    { href: '/admin', label: t.nav.dashboard, Icon: IconDashboard, exact: true },
    { href: '/admin/barbers', label: t.nav.barbers, Icon: IconBarbers, exact: false },
    { href: '/admin/services', label: t.nav.services, Icon: IconServices, exact: false },
    { href: '/admin/reviews', label: t.nav.reviews, Icon: IconReviews, exact: false },
    { href: '/admin/closures', label: t.nav.closures, Icon: IconClosures, exact: false },
    { href: '/admin/settings', label: t.nav.settings, Icon: IconSettings, exact: false },
  ];

  return (
    <nav className="ad-nav" aria-label={t.nav.ariaLabel}>
      {items.map(({ href, label, Icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? 'on' : undefined} aria-current={active ? 'page' : undefined}>
            <Icon />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
