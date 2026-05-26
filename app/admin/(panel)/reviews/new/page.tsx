import { PageHeader } from '../../../_components/PageHeader';
import { createReview } from '../../../_actions/reviews';
import { getAdminT } from '../../../_i18n/locale';
import { ReviewForm } from '../ReviewForm';

export default async function NewReviewPage() {
  const { locale, t } = await getAdminT();
  return (
    <>
      <PageHeader title={t.reviews.newTitle} />
      <ReviewForm action={createReview} locale={locale} />
    </>
  );
}
