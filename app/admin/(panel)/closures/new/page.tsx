import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { createClosure } from '../../../_actions/closures';
import { getAdminT } from '../../../_i18n/locale';
import { ClosureForm } from '../ClosureForm';

export const dynamic = 'force-dynamic';

export default async function NewClosurePage() {
  const { locale, t } = await getAdminT();
  const barbers = (await getStore().getBarbers()).sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <>
      <PageHeader title={t.closures.newTitle} />
      <ClosureForm action={createClosure} barbers={barbers} locale={locale} />
    </>
  );
}
