import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { createService } from '../../../_actions/services';
import { getAdminT } from '../../../_i18n/locale';
import { ServiceForm } from '../ServiceForm';

export const dynamic = 'force-dynamic';

export default async function NewServicePage() {
  const { locale, t } = await getAdminT();
  const barbers = (await getStore().getBarbers()).sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <>
      <PageHeader title={t.services.newTitle} />
      <ServiceForm action={createService} barbers={barbers} locale={locale} />
    </>
  );
}
