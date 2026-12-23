'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[VetCare UI Error]', error.digest ?? error.message);
  }, [error]);

  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-surface-canvas px-4 text-center text-content"
    >
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-card"
      >
        <p className="text-xs font-bold uppercase tracking-widest text-brand-text">VetCare</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-content-strong">
          Algo não saiu como esperado
        </h1>
        <p className="mt-3 text-sm leading-6 text-content-secondary">
          Ocorreu um erro inesperado ao carregar esta página. Você pode tentar novamente agora ou
          voltar para a página inicial.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-content-muted">
            Código de referência: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            Tentar novamente
          </button>
          <Link
            href="/"
            className="rounded-xl border border-line bg-surface-muted px-5 py-2.5 text-sm font-semibold text-content-primary transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            Ir para o início
          </Link>
        </div>
      </div>
    </main>
  );
}
