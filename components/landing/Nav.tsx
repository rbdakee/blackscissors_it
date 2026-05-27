'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useBooking } from '@/components/booking/BookingProvider';

// Навигация (порт index.html 387-406).
// Десктоп: бренд + nav-links (скрываются ≤1024px правилом globals.css) + Prenota.
// ≤1024px: бургер-кнопка открывает выезжающую панель со ссылками + Prenota.
// Кнопка Prenota (cta-nav) видна на всех размерах.
const SECTIONS = [
  { href: '#about', key: 'menu.about' },
  { href: '#services', key: 'menu.services' },
  { href: '#team', key: 'menu.team' },
  { href: '#gallery', key: 'menu.gallery' },
  { href: '#reviews', key: 'menu.reviews' },
  { href: '#location', key: 'menu.location' },
] as const;

export function Nav() {
  const t = useTranslations('common');
  const tNav = useTranslations('nav');
  const { openBooking } = useBooking();
  const [menuOpen, setMenuOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  // hidden: controls whether the header has slid out of view.
  // SSR-safe: starts false so initial render always shows the header.
  const [hidden, setHidden] = useState(false);

  // Keep a ref mirror of menuOpen so the scroll handler can read it without
  // being re-created on every menuOpen state change.
  const menuOpenRef = useRef(false);
  useEffect(() => {
    menuOpenRef.current = menuOpen;
  }, [menuOpen]);

  // Scroll-direction listener — rAF-throttled, passive.
  useEffect(() => {
    const SHOW_THRESHOLD = 80; // px from top — always visible in this zone
    const DEAD_ZONE = 4;       // px — ignore tiny jitter

    // Robust scroll-position reader: works regardless of which element owns the
    // scroll container. document.scrollingElement is <html> on every modern browser
    // when the viewport is the scroller (which it is now that body is overflow-x:clip
    // instead of overflow-x:hidden). Falls back to window.scrollY for safety.
    const getScrollY = () =>
      document.scrollingElement?.scrollTop ?? window.scrollY;

    let lastY = getScrollY();
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = getScrollY();
        const delta = currentY - lastY;

        if (!menuOpenRef.current) {
          if (currentY < SHOW_THRESHOLD) {
            setHidden((prev) => (prev ? false : prev));
          } else if (delta > DEAD_ZONE) {
            // Scrolling down
            setHidden((prev) => (prev ? prev : true));
          } else if (delta < -DEAD_ZONE) {
            // Scrolling up
            setHidden((prev) => (prev ? false : prev));
          }
        } else {
          // Menu is open — keep the header visible so the burger stays reachable.
          setHidden((prev) => (prev ? false : prev));
        }

        lastY = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Esc закрывает панель; при закрытии возвращаем фокус на бургер.
  // Scroll-lock: блокируем прокрутку body пока меню открыто.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    // Переносим фокус на первую ссылку в открытой панели.
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();

    // Scroll lock: save previous overflow and lock body scroll while menu is open.
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      // Restore body scroll on close / unmount.
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    burgerRef.current?.focus();
  };

  return (
    <>
      <nav className={`nav${hidden ? ' nav--hidden' : ''}`}>
        <div className="wrap">
          <a href="#" className="brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/logo-cream.png" alt={tNav('brandAlt')} />
            <span className="brand-text">
              <span className="name">{t('brandName')}</span>
              <span className="sub">{t('tagline')}</span>
            </span>
          </a>

          <div className="nav-links">
            {SECTIONS.map((s) => (
              <a key={s.href} href={s.href}>
                {t(s.key)}
              </a>
            ))}
            <button
              className="btn btn-primary btn-small cta-nav"
              onClick={() => openBooking()}
            >
              {t('bookCta')} →
            </button>
          </div>

          {/* Бургер: виден только ≤1024px (см. globals.css). */}
          <button
            ref={burgerRef}
            type="button"
            className="burger"
            aria-label={menuOpen ? tNav('closeMenu') : tNav('openMenu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className={`burger-box ${menuOpen ? 'is-open' : ''}`}>
              <span className="burger-line" />
              <span className="burger-line" />
              <span className="burger-line" />
            </span>
          </button>
        </div>
      </nav>

      {/* Затемнение + выезжающая панель — вне <nav>, чтобы position:fixed
          не наследовал containing-block от backdrop-filter на .nav. */}
      <div
        className={`menu-overlay ${menuOpen ? 'is-open' : ''}`}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <div
        id="mobile-menu"
        ref={panelRef}
        className={`menu-panel ${menuOpen ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={tNav('menuLabel')}
        aria-hidden={!menuOpen}
      >
        {/* In-panel close button — always visible inside the panel so the user
            can close even when the nav burger is behind the z-indexed panel. */}
        <button
          type="button"
          className="panel-close"
          aria-label={tNav('closeMenu')}
          tabIndex={menuOpen ? 0 : -1}
          onClick={closeMenu}
        >
          <span className="burger-box is-open" aria-hidden="true">
            <span className="burger-line" />
            <span className="burger-line" />
            <span className="burger-line" />
          </span>
        </button>

        <div className="menu-links">
          {SECTIONS.map((s) => (
            <a
              key={s.href}
              href={s.href}
              tabIndex={menuOpen ? 0 : -1}
              onClick={closeMenu}
            >
              {t(s.key)}
            </a>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-primary"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => {
            setMenuOpen(false);
            openBooking();
          }}
        >
          {t('bookCta')} →
        </button>
      </div>
    </>
  );
}
