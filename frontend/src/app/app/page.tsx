'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '../../context/index';
import { VetCareLogo } from '../../components/ui/VetCareLogo';
import { useRouteTransition } from '../../components/RouteTransition';
import { getStoredToken } from '../../services/auth.service';

const VetCareDashboard = dynamic(
  () => import('../../components/VetCareDashboard'),
  {
    ssr: false,
    loading: () => (
      <main
        id="main-content"
        className="screen-content-transition min-h-screen bg-surface-canvas flex items-center justify-center"
      >
        <div className="flex items-center gap-3 text-sm font-medium text-brand-text">
          <span className="h-5 w-5 rounded-full border-2 border-brand-border border-t-brand animate-spin" />
          Carregando seu ambiente de trabalho...
        </div>
      </main>
    ),
  },
);

export default function VetCareAppPage() {
  const { navigate } = useRouteTransition();
  const { user, isAuthenticated, isLoading, isSessionTerminated } = useAuth();

  useEffect(() => {
    if (getStoredToken()) void import('../../components/VetCareDashboard');
  }, []);

  useEffect(() => {
    if (!isLoading && (!isAuthenticated || !user) && !isSessionTerminated) {
      navigate('/login', 'replace');
    }
  }, [isAuthenticated, isLoading, user, isSessionTerminated, navigate]);

  const redirecting = !isLoading && (!isAuthenticated || !user);

  if (isLoading || redirecting) {
    return (
      <main
        id="main-content"
        className="relative min-h-screen overflow-hidden bg-surface-canvas flex items-center justify-center px-5 py-10"
      >
        <div className="absolute -top-40 -right-40 w-[500px] h-[500px] rounded-full bg-brand-100/50 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 w-[450px] h-[450px] rounded-full bg-brand-50/70 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-[430px]">
          <div className="mb-10 flex justify-center">
            <VetCareLogo size="medium" subtitle="Gestão Veterinária" />
          </div>

          <div className="bg-surface rounded-3xl border border-line shadow-modal px-7 py-10 sm:px-10">
            <div className="flex justify-center mb-8">
              <div className="relative w-[96px] h-[96px]">
                <div className="absolute inset-0 rounded-full border-[3px] border-brand-100" />
                <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-brand border-r-brand animate-spin" />
                <div className="absolute inset-[10px] rounded-full bg-brand-subtle flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--vc-brand)"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-9 h-9"
                    aria-hidden="true"
                  >
                    <path d="M12 20.5c-3.7-2.2-7-5.1-7-9.1a4.3 4.3 0 0 1 7-3.3 4.3 4.3 0 0 1 7 3.3c0 4-3.3 6.9-7 9.1Z" />
                    <path d="M9 12h6M12 9v6" />
                  </svg>
                </div>
                <span className="absolute top-1 right-1 w-3 h-3 bg-brand rounded-full border-[3px] border-surface" />
              </div>
            </div>

            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-subtle rounded-full mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
                <span className="text-[10px] font-bold tracking-[1.5px] text-brand-text">
                  {redirecting ? 'REDIRECIONANDO' : 'PREPARANDO AMBIENTE'}
                </span>
              </div>
              <p className="text-sm leading-6 text-content-secondary max-w-[290px] mx-auto">
                {redirecting
                  ? 'Estamos levando você para a página de acesso. Aguarde um instante.'
                  : 'Estamos preparando seu ambiente de trabalho para oferecer uma experiência completa.'}
              </p>
            </div>

            <div className="bg-surface-muted border border-line rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-subtle flex items-center justify-center shrink-0">
                  <svg
                    className="w-5 h-5 text-brand"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-content-strong">
                    {redirecting ? 'Encaminhando para login' : 'Verificando sua autenticação'}
                  </p>
                  <p className="text-[11px] text-content-muted mt-0.5">
                    {redirecting ? 'Aguarde o redirecionamento' : 'Validando suas credenciais de acesso'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" />
                  <span className="text-[10px] font-semibold text-brand-text">
                    {redirecting ? 'Aguarde' : 'Ativo'}
                  </span>
                </div>
              </div>
              {!redirecting && (
                <div className="mt-4">
                  <div className="h-[4px] rounded-full bg-brand-100 overflow-hidden">
                    <div className="h-full w-[40%] bg-brand rounded-full animate-loading-bar" />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 mt-7 text-content-muted">
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              </svg>
              <span className="text-[11px] font-medium">Acesso seguro · Ambiente protegido</span>
            </div>
          </div>

          <p className="text-center text-xs text-content-muted mt-8">
            © {new Date().getFullYear()} VetCare. Todos os direitos reservados.
          </p>
        </div>
      </main>
    );
  }

  return (
    <div id="main-content" className="screen-content-transition">
      <VetCareDashboard />
    </div>
  );
}
