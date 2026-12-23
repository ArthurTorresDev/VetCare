'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { List, Moon, Sun, X, ArrowRight } from '@phosphor-icons/react';
import { VetCareLogo } from '../ui/VetCareLogo';
import { UserPreferencesRepository } from '../../repositories/index';
import { RippleAction, ScrollProgressBar } from './MotionPrimitives';

/* Lei de Hick: apenas 5 links essenciais no header principal */
const NAV_LINKS = [
  { href: '/plataforma', label: 'Plataforma' },
  { href: '/funcionalidades', label: 'Funcionalidades' },
  { href: '/planos', label: 'Planos' },
  { href: '/blog', label: 'Blog' },
  { href: '/duvidas', label: 'Dúvidas' },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const pathname = usePathname();

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    document.documentElement.classList.add('theme-changing');
    document.documentElement.dataset.theme = next;
    UserPreferencesRepository.setTheme(next);
    setTheme(next);
    window.setTimeout(() => {
      document.documentElement.classList.remove('theme-changing');
    }, 240);
  };

  return (
    <>
      <ScrollProgressBar />
      <header
        className={`sticky top-0 z-header transition-all duration-200 ${
          scrolled
            ? 'bg-surface/92 backdrop-blur-md border-b border-line shadow-card'
            : 'bg-surface-canvas/85 backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="vc-web-container flex h-[var(--vc-web-header-height)] items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="VetCare — Página inicial"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <VetCareLogo size="small" subtitle="Management Platform" />
          </Link>

          <nav aria-label="Navegação institucional" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? 'page' : undefined}
                className={`rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${pathname === link.href ? 'bg-brand-subtle text-brand-text' : 'text-content-secondary hover:bg-surface-raised hover:text-content-strong'}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              aria-pressed={theme === 'dark'}
              className="vc-tactile flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-content-secondary hover:border-brand-border hover:bg-brand-subtle hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {theme === 'light' ? <Sun size={18} weight="duotone" /> : <Moon size={18} weight="duotone" />}
            </button>

            <RippleAction
              href="/login"
              useNextLink
              className="hidden sm:inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-content-primary hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Entrar
            </RippleAction>

            <RippleAction
              href="/login?mode=cadastro"
              useNextLink
              className="hidden md:inline-flex h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Criar conta
              <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
            </RippleAction>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              aria-expanded={menuOpen}
              aria-controls="mobile-web-nav"
              className="vc-tactile inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-content-primary lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {menuOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            id="mobile-web-nav"
            className="border-t border-line bg-surface px-4 pb-5 pt-3 shadow-card-hover lg:hidden animate-fadeIn"
          >
            <nav aria-label="Menu mobile" className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={pathname === link.href ? 'page' : undefined}
                  className={`rounded-xl px-4 py-3 text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${pathname === link.href ? 'bg-brand-subtle text-brand-text' : 'text-content-secondary hover:bg-surface-raised hover:text-content-strong'}`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4">
              <RippleAction
                href="/login"
                useNextLink
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 items-center justify-center rounded-xl border border-line bg-surface-muted px-4 text-sm font-semibold text-content-primary"
              >
                Entrar no painel
              </RippleAction>
              <RippleAction
                href="/login?mode=cadastro"
                useNextLink
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-hover"
              >
                Criar conta grátis
                <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
              </RippleAction>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
