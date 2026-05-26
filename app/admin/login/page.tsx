import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '../_components/session';
import { AdminLangSwitch } from '../_components/AdminLangSwitch';
import { getAdminT } from '../_i18n/locale';
import { LoginForm } from './LoginForm';

export const metadata = { title: 'Accesso — Black Scissors Admin' };

// Pagina di login (fuori dal route group (panel) → nessuna chrome/sidebar).
export default async function LoginPage() {
  // Già autenticato → vai al pannello.
  const session = await getSession();
  if (session) redirect('/admin');

  const { locale, t } = await getAdminT();

  return (
    <main className="ad-login">
      <div className="ad-login-card">
        <div className="ad-login-top">
          <AdminLangSwitch locale={locale} />
        </div>
        <div className="ad-login-brand">
          <div className="name">Black Scissors</div>
          <div className="sub">{t.common.brandSince}</div>
          <div className="tag">{t.common.brandTagline}</div>
        </div>
        <Suspense fallback={null}>
          <LoginForm locale={locale} />
        </Suspense>
        <p className="ad-login-hint">
          {t.auth.loginHintIntro}
          <br />
          <code>admin@local</code> / <code>blackscissors</code>
        </p>
      </div>
    </main>
  );
}
