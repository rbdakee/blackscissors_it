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

          {/* Бургер: виден только ≤1024px (см. styled-jsx ниже). */}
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

      <style jsx>{`
        /* Бургер скрыт на десктопе, показывается ≤1024px (как и скрытие nav-links). */
        .burger {
          display: none;
          margin-left: auto;
          width: 44px;
          height: 44px;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--line);
          border-radius: 2px;
          background: transparent;
          color: var(--cream);
          cursor: pointer;
          flex: none;
        }
        .burger:hover {
          border-color: var(--red-bright);
        }
        .burger:focus-visible {
          outline: 2px solid var(--red-bright);
          outline-offset: 2px;
        }
        .burger-box {
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 5px;
          width: 22px;
        }
        .burger-line {
          display: block;
          height: 2px;
          width: 100%;
          background: var(--cream);
          border-radius: 2px;
          transition: transform 0.25s ease, opacity 0.2s ease;
        }
        .burger-box.is-open .burger-line:nth-child(1) {
          transform: translateY(7px) rotate(45deg);
        }
        .burger-box.is-open .burger-line:nth-child(2) {
          opacity: 0;
        }
        .burger-box.is-open .burger-line:nth-child(3) {
          transform: translateY(-7px) rotate(-45deg);
        }

        .menu-overlay {
          position: fixed;
          inset: 0;
          /* z-index above .nav (60) so the dimming covers the header and utility strip */
          z-index: 100;
          background: rgba(0, 0, 0, 0.6);
          opacity: 0;
          visibility: hidden;
          transition: opacity 0.25s ease, visibility 0.25s ease;
        }
        .menu-overlay.is-open {
          opacity: 1;
          visibility: visible;
        }

        .menu-panel {
          position: fixed;
          top: 0;
          right: 0;
          /* z-index above overlay (100) and .nav (60); below grain overlay (1000) */
          z-index: 101;
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: min(82vw, 340px);
          height: 100%;
          padding: 88px 28px 32px;
          background: var(--bg-elevated);
          border-left: 1px solid var(--line);
          box-shadow: -24px 0 60px rgba(0, 0, 0, 0.5);
          transform: translateX(100%);
          transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          visibility: hidden;
        }
        .menu-panel.is-open {
          transform: translateX(0);
          visibility: visible;
        }

        /* Close button inside the panel — sits in the top-right within the 88px
           padding area; matches the burger's bordered-square style. */
        .panel-close {
          position: absolute;
          top: 20px;
          right: 20px;
          width: 44px;
          height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid var(--line);
          border-radius: 2px;
          background: transparent;
          color: var(--cream);
          cursor: pointer;
          flex: none;
        }
        .panel-close:hover {
          border-color: var(--red-bright);
        }
        .panel-close:focus-visible {
          outline: 2px solid var(--red-bright);
          outline-offset: 2px;
        }
        .menu-links {
          display: flex;
          flex-direction: column;
          margin-bottom: 24px;
        }
        .menu-links a {
          font-family: 'Archivo', sans-serif;
          font-weight: 600;
          font-size: 13px;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          color: var(--cream-dim);
          padding: 16px 0;
          border-bottom: 1px solid var(--line);
        }
        .menu-links a:hover,
        .menu-links a:focus-visible {
          color: var(--cream);
        }
        .menu-links a:focus-visible,
        .menu-panel .btn:focus-visible {
          outline: 2px solid var(--red-bright);
          outline-offset: 2px;
        }
        .menu-panel .btn {
          width: 100%;
          justify-content: center;
          margin-top: auto;
        }

        @media (max-width: 1024px) {
          .burger {
            display: inline-flex;
          }
        }
        @media (min-width: 1025px) {
          /* На десктопе панель/оверлей не участвуют в раскладке и не фокусируемы. */
          .menu-overlay,
          .menu-panel {
            display: none;
          }
        }
      `}</style>
    </>
  );
}
