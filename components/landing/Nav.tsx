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

  // Esc закрывает панель; при закрытии возвращаем фокус на бургер.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    // Переносим фокус на первую ссылку в открытой панели.
    panelRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    burgerRef.current?.focus();
  };

  return (
    <nav className="nav">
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

      {/* Затемнение + выезжающая панель */}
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
          z-index: 58;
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
          z-index: 59;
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
    </nav>
  );
}
