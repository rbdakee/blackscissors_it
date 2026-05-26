import { requireSession } from '../_components/session';
import { AdminNav } from '../_components/AdminNav';
import { AdminLangSwitch } from '../_components/AdminLangSwitch';
import { logoutAction } from '../_actions/auth';
import { getAdminT } from '../_i18n/locale';

// Chrome dell'admin autenticato: sidebar + topbar. Avvolge tutte le pagine del
// pannello (route group (panel) → gli URL restano /admin, /admin/barbers, …).
// Ri-verifica la sessione lato server (difesa in profondità oltre al middleware).
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const { locale, t } = await getAdminT();

  return (
    <div className="ad-shell">
      <aside className="ad-sidebar">
        <div className="ad-brand">
          <span className="name">Black Scissors</span>
          <span className="sub">{t.common.brandSince}</span>
          <span className="tag">{t.common.brandTagline}</span>
        </div>
        <AdminNav locale={locale} />
        <div className="ad-sidebar-foot">
          <div className="who">{session.sub}</div>
          <div className="ad-topbar-actions" style={{ marginBottom: 10 }}>
            <AdminLangSwitch locale={locale} />
          </div>
          <form action={logoutAction}>
            <button type="submit" className="ad-btn ad-btn-ghost ad-btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
              {t.auth.logout}
            </button>
          </form>
        </div>
      </aside>
      <div className="ad-main">{children}</div>
    </div>
  );
}
