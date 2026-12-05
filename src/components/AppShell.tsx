'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { SALON_CONFIG } from '@/config/salon.config';
import { useSalon } from '@/lib/store/salon-context';

let cachedAdminAuth: boolean | null = null;

const BASE_NAV_ITEMS = [
  { href: '/', label: 'Вітрина' },
  { href: '/book', label: 'Запис' },
  { href: '/cabinet', label: 'Кабінет клієнта' },
  { href: '/experts', label: 'Експерти' },
  { href: '/master', label: 'Майстер' },
  { href: '/admin', label: 'Адмін' },
  { href: '/qr', label: 'QR' },
];

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { activeClient, state } = useSalon();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => cachedAdminAuth ?? false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    const syncAdminSession = async (force = false) => {
      if (!force && cachedAdminAuth !== null) {
        if (active) setIsAdmin(cachedAdminAuth);
        return;
      }
      try {
        const res = await fetch('/api/admin/session', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { authenticated: boolean };
        cachedAdminAuth = Boolean(data.authenticated);
        if (active) setIsAdmin(cachedAdminAuth);
      } catch {
        cachedAdminAuth = false;
        if (active) setIsAdmin(false);
      }
    };
    void syncAdminSession(false);
    const handler = () => {
      void syncAdminSession(true);
    };
    window.addEventListener('tarven-admin-session-changed', handler);
    return () => {
      active = false;
      window.removeEventListener('tarven-admin-session-changed', handler);
    };
  }, []);

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS.slice(0, 6),
        { href: '/admin/analytics', label: 'Аналітика' },
        ...BASE_NAV_ITEMS.slice(6),
      ]
    : BASE_NAV_ITEMS;

  const openHotSlotsCount = state.hotSlots.filter((h) => h.status === 'open').length;
  const pendingBookingsCount = state.appointments.filter((a) => a.status === 'pending').length;

  return (
    <>
      <a className="skip-link" href="#main-content">
        Перейти до основного змісту
      </a>
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 68,
          background: 'var(--p-bg)',
          borderBottom: '1px solid rgba(34, 38, 31, 0.14)',
          zIndex: 30,
        }}
      >
        <div
          className="ws-container"
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              color: 'var(--p-ink)',
              textDecoration: 'none',
            }}
          >
            <span className="mark" data-mark="dots" aria-hidden="true" />
            <span>{SALON_CONFIG.brandName}</span>
          </Link>

          <nav
            aria-label="Навігація системи"
            className="hidden lg:flex items-center gap-5"
          >
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  style={{
                    fontSize: 15,
                    fontWeight: active ? 600 : 500,
                    color: active ? 'var(--p-action)' : 'var(--p-ink)',
                    textDecoration: 'none',
                    borderBottom: active ? '2px solid var(--p-action)' : '2px solid transparent',
                    paddingBlock: 6,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {item.label}
                  {item.href === '/cabinet' && openHotSlotsCount > 0 ? (
                    <span className="ws-badge ws-badge--accent" style={{ padding: '1px 6px', fontSize: 12 }}>
                      -{state.hotSlots[0]?.discountPercent ?? 15}%
                    </span>
                  ) : null}
                  {item.href === '/admin' && pendingBookingsCount > 0 ? (
                    <span className="ws-badge ws-badge--warn" style={{ padding: '1px 6px', fontSize: 12 }}>
                      {pendingBookingsCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-sm" style={{ color: 'var(--p-muted)' }}>
              {activeClient.fullName}
            </span>
            <button
              ref={menuButtonRef}
              type="button"
              className="lg:!hidden ws-btn ws-btn--secondary"
              style={{ minHeight: 44, minWidth: 44, padding: '0 14px' }}
              aria-expanded={menuOpen}
              aria-controls="ws-mobile-nav"
              aria-label="Відкрити меню"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? 'Закрити' : 'Меню'}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id="ws-mobile-nav"
            aria-label="Мобільна навігація"
            className="lg:hidden"
            style={{
              background: 'var(--p-bg)',
              borderBottom: '1px solid rgba(34, 38, 31, 0.16)',
              padding: '16px 24px',
            }}
          >
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname === item.href ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  style={{
                    fontSize: 17,
                    minHeight: 44,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBlock: 6,
                    color: pathname === item.href ? 'var(--p-action)' : 'var(--p-ink)',
                    fontWeight: pathname === item.href ? 600 : 500,
                    textDecoration: 'none',
                  }}
                >
                  <span>{item.label}</span>
                  {item.href === '/cabinet' && openHotSlotsCount > 0 ? (
                    <span className="ws-badge ws-badge--accent" style={{ padding: '2px 8px', fontSize: 12 }}>
                      -{state.hotSlots[0]?.discountPercent ?? 15}%
                    </span>
                  ) : null}
                  {item.href === '/admin' && pendingBookingsCount > 0 ? (
                    <span className="ws-badge ws-badge--warn" style={{ padding: '2px 8px', fontSize: 12 }}>
                      {pendingBookingsCount}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          </nav>
        ) : null}
      </header>

      <main id="main-content" tabIndex={-1} className="ws-page">
        <div className="ws-container">
          <div
            style={{
              paddingBottom: 24,
              marginBottom: 28,
              borderBottom: '1px solid rgba(34, 38, 31, 0.14)',
            }}
          >
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(28px, 3vw, 40px)',
                lineHeight: 1.15,
                fontWeight: 400,
                margin: '0 0 8px',
              }}
            >
              {title}
            </h1>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: 'var(--p-muted)', maxWidth: '68ch' }}>
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </main>
    </>
  );
}
