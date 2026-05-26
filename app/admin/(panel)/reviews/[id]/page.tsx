import { notFound } from 'next/navigation';
import { getStore } from '@/lib/store';
import { PageHeader } from '../../../_components/PageHeader';
import { updateReview } from '../../../_actions/reviews';
import { getAdminT } from '../../../_i18n/locale';
import { ReviewForm } from '../ReviewForm';

export const dynamic = 'force-dynamic';

export default async function EditReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { locale, t } = await getAdminT();
  const review = (await getStore().getReviews()).find((r) => r.id === id);
  if (!review) notFound();

  const action = updateReview.bind(null, id);
  return (
    <>
      <PageHeader title={`${t.reviews.editTitlePrefix}${review.author}`} />
      <ReviewForm action={action} review={review} locale={locale} />
    </>
  );
}
