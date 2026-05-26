import { getTranslations } from 'next-intl/server';
import { CtaBookButton } from './CtaBookButton';

// CTA-полоса (WP-E): фон vibe_3 через CSS, заголовок + script-подпись + кнопка записи.
export async function CtaStrip() {
  const t = await getTranslations('cta');

  return (
    <section className="cta-strip">
      <div className="cta-strip-inner wrap">
        <div className="eyebrow" style={{ marginBottom: 20 }}>
          {t('eyebrow')}
        </div>
        <h2 className="display">
          {t('titleLine1')}
          <br />
          {t.rich('titleLine2', {
            red: (c) => <span className="red">{c}</span>,
          })}
        </h2>
        <div className="sub">{t('sub')}</div>
        <br />
        <CtaBookButton label={t('book')} />
      </div>
    </section>
  );
}
