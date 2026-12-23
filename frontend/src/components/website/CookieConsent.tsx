'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, ShieldCheck } from '@phosphor-icons/react';

export const COOKIE_CONSENT_KEY = 'vetcare_cookie_consent';
export const COOKIE_CONSENT_EVENT = 'vetcare:cookie-consent-updated';

export type CookieConsentValue = 'accepted' | 'essential';

export function readCookieConsent(): CookieConsentValue | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (raw === 'accepted' || raw === 'essential') return raw;
    return null;
  } catch {
    return null;
  }
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setVisible(true);
    }
  }, []);

  const saveConsent = (value: CookieConsentValue) => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
    } catch {
      // Fallback silencioso quando localStorage está bloqueado
    }
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Preferências de cookies e privacidade"
      className="fixed bottom-4 left-4 right-4 z-toast mx-auto max-w-2xl rounded-2xl border border-line bg-surface p-5 shadow-modal sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
          <Cookie size={22} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-sm font-bold text-content-strong">
            Privacidade e uso de cookies (LGPD)
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-content-secondary">
            Usamos armazenamento local estritamente necessário para manter sua sessão e suas
            preferências de tema. Cookies ou scripts de análise de audiência só são ativados com o
            seu consentimento. Saiba mais em nossa{' '}
            <Link
              href="/cookies"
              className="font-semibold text-brand-text underline underline-offset-2 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Política de Cookies
            </Link>{' '}
            e na{' '}
            <Link
              href="/privacidade"
              className="font-semibold text-brand-text underline underline-offset-2 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Política de Privacidade
            </Link>
            .
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => saveConsent('accepted')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <ShieldCheck size={15} weight="bold" aria-hidden="true" />
              Aceitar todos
            </button>
            <button
              type="button"
              onClick={() => saveConsent('essential')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-line bg-surface-muted px-4 text-xs font-semibold text-content-primary transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              Apenas essenciais
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
