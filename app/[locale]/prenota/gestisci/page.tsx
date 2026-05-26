import { setRequestLocale } from 'next-intl/server';
import { getStore } from '@/lib/store';
import { ManageClient } from './ManageClient';
import type { ManageSettings } from './manageUtils';

export const dynamic = 'force-dynamic';

export default async function ManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);

  // getStore() stays server-side only; we project just the fields the client needs.
  const settings = await getStore().getSettings();
  const projected: ManageSettings = {
    timezone: settings.timezone,
    maxAdvanceDays: settings.maxAdvanceDays,
    openingHours: settings.openingHours,
    phone: settings.contacts.phone,
    address: settings.contacts.address,
  };

  return <ManageClient token={token ?? ''} settings={projected} />;
}
