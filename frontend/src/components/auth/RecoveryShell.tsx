import type { ReactNode } from 'react';
import Link from 'next/link';
import { VetCareLogo } from '../ui/VetCareLogo';

interface RecoveryShellProps {
  step: 1 | 2 | 3;
  children: ReactNode;
}

export function RecoveryShell({ step, children }: RecoveryShellProps) {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-surface-canvas font-sans text-content antialiased">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand-subtle/90 blur-3xl" />
        <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-brand-100/40 blur-3xl" />
      </div>

      <header className="relative z-10 flex items-center justify-between border-b border-line bg-surface/90 px-6 py-3.5 backdrop-blur-xl sm:px-10">
        <Link
          href="/login"
          className="flex items-center gap-2.5"
          aria-label="VetCare - voltar ao login"
        >
          <VetCareLogo size="small" />
        </Link>
        <Link
          href="/login"
          className="text-xs font-semibold text-content-muted transition-colors hover:text-brand-text"
        >
          Voltar para entrar
        </Link>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-8">
        <section className="w-full max-w-[460px] rounded-3xl border border-line bg-surface p-7 shadow-card-hover sm:p-10">
          <div className="mb-6 flex items-center gap-2" aria-label={`Etapa ${step} de 3`}>
            {[1, 2, 3].map((item) => (
              <span
                key={item}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  item <= step ? 'bg-brand-primary' : 'bg-surface-raised'
                }`}
              />
            ))}
            <span className="ml-1 shrink-0 text-[11px] font-bold text-content-muted">
              {step} de 3
            </span>
          </div>

          <div className="mb-5 rounded-xl border border-brand-border bg-brand-subtle px-3.5 py-3 text-xs leading-relaxed text-brand-text">
            Protótipo visual: esta sequência não envia e-mail, não valida códigos e não altera
            senhas.
          </div>

          {children}
        </section>
      </div>

      <footer className="relative z-10 border-t border-line bg-surface/80 px-6 py-4 text-center text-xs text-content-muted backdrop-blur-md">
        VetCare · Gestão Veterinária
      </footer>
    </main>
  );
}
