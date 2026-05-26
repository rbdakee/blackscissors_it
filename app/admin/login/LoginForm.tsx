'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getAdminDict, type AdminLocale } from '../_i18n/dict';

export function LoginForm({ locale }: { locale: AdminLocale }) {
  const t = getAdminDict(locale).auth;
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') || '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        router.replace(from.startsWith('/admin') ? from : '/admin');
        router.refresh();
      } else if (res.status === 401) {
        setError(t.errInvalid);
      } else {
        setError(t.errGeneric);
      }
    } catch {
      setError(t.errNetwork);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="ad-form" onSubmit={onSubmit} noValidate>
      {error && <div className="ad-alert ad-alert-error">{error}</div>}
      <div className="ad-field">
        <label htmlFor="email">{t.email}</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          className="ad-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoFocus
        />
      </div>
      <div className="ad-field">
        <label htmlFor="password">{t.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="ad-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <button type="submit" className="ad-btn ad-btn-primary" disabled={loading}>
        {loading ? t.signingIn : t.signIn}
      </button>
    </form>
  );
}
