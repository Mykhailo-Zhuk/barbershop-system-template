'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';

interface AdminGuardProps {
  children: (controls: { logout: () => Promise<void> }) => React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const [status, setStatus] = useState<'loading' | 'unauthenticated' | 'authenticated'>('loading');
  const [demoPinHint, setDemoPinHint] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/session', { cache: 'no-store' });
      if (!res.ok) {
        setStatus('unauthenticated');
        return;
      }
      const data = (await res.json()) as {
        authenticated: boolean;
        demoPinHint?: string | null;
      };
      setDemoPinHint(data.demoPinHint ?? null);
      setStatus(data.authenticated ? 'authenticated' : 'unauthenticated');
    } catch {
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || 'Невірний PIN-код адміністратора.');
        return;
      }
      setPin('');
      setStatus('authenticated');
      window.dispatchEvent(new Event('tarven-admin-session-changed'));
    } catch {
      setError('Не вдалося перевірити доступ. Спробуйте ще раз.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = useCallback(async () => {
    try {
      await fetch('/api/admin/session', { method: 'DELETE' });
    } finally {
      setStatus('unauthenticated');
      window.dispatchEvent(new Event('tarven-admin-session-changed'));
    }
  }, []);

  if (status === 'loading') {
    return (
      <div className="ws-panel max-w-lg mx-auto text-center">
        <p className="m-0 text-sm" style={{ color: 'var(--p-muted)' }}>
          Перевіряємо права доступу адміністратора...
        </p>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return (
      <div className="ws-panel max-w-lg mx-auto flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <Lock size={22} style={{ color: 'var(--p-action)', flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <span className="ws-badge ws-badge--warn mb-2">Лише для адміністратора</span>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 24,
                fontWeight: 400,
                margin: '4px 0 6px',
              }}
            >
              Вхід до закритої аналітики
            </h2>
            <p className="m-0 text-sm" style={{ color: 'var(--p-muted)', lineHeight: 1.55 }}>
              Фінансові показники, конверсія «Гарячих вікон», рейтинг майстрів і приватні алерти
              відгуків приховані від клієнтів і майстрів.
            </p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div>
            <label className="ws-label" htmlFor="admin-pin">
              PIN-код адміністратора
            </label>
            <input
              id="admin-pin"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              className="ws-input"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Введіть PIN"
              required
            />
            {demoPinHint ? (
              <p className="mt-2 mb-0 text-xs" style={{ color: 'var(--p-muted)' }}>
                Локальний демо-режим: PIN за замовчуванням <strong>{demoPinHint}</strong>{' '}
                (задається через <code>ADMIN_ACCESS_PIN</code> у <code>.env.local</code>).
              </p>
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="m-0 text-sm" style={{ color: '#8f261e' }}>
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="submit" className="ws-btn ws-btn--primary" disabled={submitting}>
              <ShieldCheck size={16} aria-hidden="true" />
              <span>{submitting ? 'Перевірка...' : 'Підтвердити права адміна'}</span>
            </button>
            <Link className="link text-sm" href="/cabinet">
              Повернутися до кабінету клієнта
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <span className="ws-badge ws-badge--accent inline-flex items-center gap-1.5">
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Активна сесія адміністратора</span>
        </span>
        <button
          type="button"
          className="ws-btn ws-btn--secondary"
          style={{ minHeight: 36, fontSize: 13, padding: '0 12px' }}
          onClick={() => {
            void handleLogout();
          }}
        >
          <LogOut size={14} aria-hidden="true" />
          <span>Вийти з режиму адміна</span>
        </button>
      </div>
      {children({ logout: handleLogout })}
    </div>
  );
}
