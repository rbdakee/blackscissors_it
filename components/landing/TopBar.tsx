import { getTranslations } from 'next-intl/server';
import { getStore } from '@/lib/store';
import { LangSwitcher } from './LangSwitcher';

// Верхняя utility-полоса (порт index.html 371-384).
// Server component: статус «открыто/закрыто сегодня» вычисляется из openingHours
// по new Date().getDay() (0=вс..6=сб). Переключатель IT/EN — клиентский ребёнок.
export async function TopBar() {
  const t = await getTranslations('nav');
  const settings = await getStore().getSettings();
  const { phone, address } = settings.contacts;

  const todayWeekday = new Date().getDay();
  const today = settings.openingHours.find((h) => h.weekday === todayWeekday);
  const isOpen = today != null && !today.closed && today.start && today.end;

  const statusLabel = isOpen
    ? t('openToday', { hours: `${today!.start} — ${today!.end}` })
    : t('closedToday');

  // tel: ссылка без пробелов; отображаемый текст — как в настройках.
  const telHref = `tel:${phone.replace(/\s+/g, '')}`;

  return (
    <div className="utility">
      <div className="wrap">
        <div>
          <span className="util-dot" />
          {statusLabel}
        </div>
        <div className="util-right">
          <a href={telHref} className="util-phone">{phone}</a>
          <span className="util-sep">·</span>
          <a href="#location" className="util-address">{address}</a>
          <LangSwitcher />
        </div>
      </div>
    </div>
  );
}
