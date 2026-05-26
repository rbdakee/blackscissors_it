import { PageHeader } from '../../../_components/PageHeader';
import { serviceAccountEmail } from '../../../_components/helpers';
import { createBarber } from '../../../_actions/barbers';
import { getAdminT } from '../../../_i18n/locale';
import { BarberForm } from '../BarberForm';

export default async function NewBarberPage() {
  const { locale, t } = await getAdminT();
  return (
    <>
      <PageHeader title={t.barbers.newTitle} />
      <BarberForm action={createBarber} serviceAccountEmail={serviceAccountEmail()} locale={locale} />
    </>
  );
}
