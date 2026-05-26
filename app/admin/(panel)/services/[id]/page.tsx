import { notFound } from 'next/navigation';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { updateService } from '../../../_actions/services';
import { getAdminT } from '../../../_i18n/locale';
import { ServiceForm } from '../ServiceForm';

export const dynamic = 'force-dynamic';

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { locale, t } = await getAdminT();
  const store = getStore();
  const [services, barbers] = await Promise.all([store.getServices(), store.getBarbers()]);
  const service = services.find((s) => s.id === id);
  if (!service) notFound();

  const action = updateService.bind(null, id);
  return (
    <>
      <PageHeader title={`${t.services.editTitlePrefix}${service.nameIt}`} />
      <ServiceForm
        action={action}
        service={service}
        barbers={barbers.sort((a, b) => a.sortOrder - b.sortOrder)}
        locale={locale}
      />
    </>
  );
}
