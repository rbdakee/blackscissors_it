import { notFound } from 'next/navigation';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { serviceAccountEmail } from '../../../_components/helpers';
import { updateBarber } from '../../../_actions/barbers';
import { getAdminT } from '../../../_i18n/locale';
import { BarberForm } from '../BarberForm';

export const dynamic = 'force-dynamic';

export default async function EditBarberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { locale, t } = await getAdminT();
  const barber = (await getStore().getBarbers()).find((b) => b.id === id);
  if (!barber) notFound();

  const action = updateBarber.bind(null, id);

  return (
    <>
      <PageHeader title={`${t.barbers.editTitlePrefix}${barber.name}`} />
      <BarberForm action={action} barber={barber} serviceAccountEmail={serviceAccountEmail()} locale={locale} />
    </>
  );
}
