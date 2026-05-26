import { getTranslations } from 'next-intl/server';
import { getStore } from '@/lib/store';

// Футер (порт index.html 896-936): 4 колонки + нижняя строка.
// Контакты (телефон/whatsapp/instagram/email) тянутся из settings.contacts.
export async function Footer() {
  const t = await getTranslations('footer');
  const { contacts } = await getStore().getSettings();

  const digits = (s: string) => s.replace(/[^\d+]/g, '');
  const telHref = `tel:${digits(contacts.phone)}`;
  // WhatsApp: предпочитаем явный номер из настроек, иначе телефон. wa.me без «+».
  const waNumber = digits(contacts.whatsapp || contacts.phone).replace(/^\+/, '');
  const waHref = `https://wa.me/${waNumber}`;
  // Instagram: handle вида @name → https://instagram.com/name
  const igHandle = contacts.instagram.replace(/^@/, '');
  const igHref = `https://instagram.com/${igHandle}`;
  const mailHref = `mailto:${contacts.email}`;

  return (
    <footer>
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/logo-cream.png" alt={t('brandAlt')} />
            <p>{t('blurb')}</p>
          </div>

          <div className="foot-col">
            <h5>{t('navHeading')}</h5>
            <a href="#about">{t('nav.about')}</a>
            <a href="#services">{t('nav.services')}</a>
            <a href="#team">{t('nav.team')}</a>
            <a href="#gallery">{t('nav.gallery')}</a>
            <a href="#reviews">{t('nav.reviews')}</a>
          </div>

          <div className="foot-col">
            <h5>{t('servicesHeading')}</h5>
            <a href="#services">{t('services.cutMen')}</a>
            <a href="#services">{t('services.fade')}</a>
            <a href="#services">{t('services.beard')}</a>
            <a href="#services">{t('services.balayage')}</a>
            <a href="#services">{t('services.colorWomen')}</a>
          </div>

          <div className="foot-col">
            <h5>{t('contactsHeading')}</h5>
            <a href={telHref}>{contacts.phone}</a>
            <a href={waHref} target="_blank" rel="noopener noreferrer">
              {t('whatsapp')}
            </a>
            <a href={igHref} target="_blank" rel="noopener noreferrer">
              {t('instagram')}
            </a>
            <a href={mailHref}>{contacts.email}</a>
          </div>
        </div>

        <div className="foot-bottom">
          <div>{t('copyright')}</div>
          <div style={{ display: 'flex', gap: 18 }}>
            <a href="#">{t('privacy')}</a>
            <a href="#">{t('cookie')}</a>
            <a href="#">{t('careers')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
