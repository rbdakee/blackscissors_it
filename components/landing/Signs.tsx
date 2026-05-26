import { getTranslations } from 'next-intl/server';

export async function Signs() {
  const t = await getTranslations('signs');

  return (
    <section className="signs" style={{ padding: '60px 0' }}>
      <div className="wrap">
        <div className="signs-grid">
          <div className="sign sign-1">
            <div className="lbl">{t('sign1.top')}</div>
            <div className="big">{t('sign1.big')}</div>
            <div className="lbl">{t('sign1.bottom')}</div>
          </div>
          <div className="sign sign-2">
            <div className="lbl">{t('sign2.top')}</div>
            <div className="dot" />
            <div className="lbl">{t('sign2.bottom')}</div>
          </div>
          <div className="sign sign-3">
            <div className="lbl">{t('sign3.top')}</div>
            <div className="big">{t('sign3.big')}</div>
            <div className="lbl">{t('sign3.bottom')}</div>
          </div>
          <div className="sign sign-4">
            <div className="lbl">{t('sign4.top')}</div>
            <div className="big">{t('sign4.big')}</div>
            <div className="lbl">{t('sign4.bottom')}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
