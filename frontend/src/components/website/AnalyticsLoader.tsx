'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';
import { COOKIE_CONSENT_EVENT, readCookieConsent } from './CookieConsent';

interface AnalyticsLoaderProps {
  measurementId?: string;
}

/**
 * Carrega Google Analytics 4 apenas após consentimento explícito do usuário (LGPD).
 */
export function AnalyticsLoader({ measurementId }: AnalyticsLoaderProps) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!measurementId) return;

    const syncConsent = () => {
      setAllowed(readCookieConsent() === 'accepted');
    };

    syncConsent();
    window.addEventListener(COOKIE_CONSENT_EVENT, syncConsent);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, syncConsent);
  }, [measurementId]);

  if (!measurementId || !allowed) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', ${JSON.stringify(measurementId)}, { anonymize_ip: true });
        `}
      </Script>
    </>
  );
}
