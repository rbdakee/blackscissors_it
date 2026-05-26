import { notFound } from 'next/navigation';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { updateClosure } from '../../../_actions/closures';
import { getAdminT } from '../../../_i18n/locale';
import { ClosureForm } from '../ClosureForm';

export const dynamic = 'force-dynamic';

export default async function EditClosurePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { locale, t } = await getAdminT();
  const store = getStore();
  const [closures, barbers] = await Promise.all([store.getClosures(), store.getBarbers()]);
  const closure = closures.find((c) => c.id === id);
  if (!closure) notFound();

  const action = updateClosure.bind(null, id);
  return (
    <>
      <PageHeader title={t.closures.editTitle} />
      <ClosureForm
        action={action}
        closure={closure}
        barbers={barbers.sort((a, b) => a.sortOrder - b.sortOrder)}
        locale={locale}
      />
    </>
  );
}
