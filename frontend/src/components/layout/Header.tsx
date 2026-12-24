'use client';

import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  User,
  CaretDown,
  SignOut,
  SquaresFour,
  CalendarBlank,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import { PeriodFilter } from '@vetcare/shared';
import { TabType, DisplayMode } from '../../types/index';
import { getExportXmlUrl } from '../../services/appointment.service';
import { ProfileModal, ProfileDetails } from '../modals/ProfileModal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useAuth } from '../../context/index';
import { updateCurrentUser, fetchFotoPerfil } from '../../services/auth.service';
import { UserPreferencesRepository } from '../../repositories/index';
import { useRouteTransition } from '../RouteTransition';

interface HeaderProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  plan?: 'FREE' | 'BASIC' | 'PLUS' | 'PREMIUM';
  periodFilter: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => void;
}

const PLAN_LABELS: Record<'FREE' | 'BASIC' | 'PLUS' | 'PREMIUM', string> = {
  FREE: 'Plano Free',
  BASIC: 'Plano Básico',
  PLUS: 'Plano Plus',
  PREMIUM: 'Plano Premium',
};

const TAB_TITLES: Record<TabType, string> = {
  DASHBOARD: 'Agenda',
  CLIENTES: 'Tutores & Pets',
  SERVICOS: 'Serviços',
  VETERINARIOS: 'Veterinários',
  CONSULTORIOS: 'Consultórios',
  CONSULTAS_REALIZADAS: 'Realizadas',
  CANCELADAS: 'Canceladas',
  RELATORIOS: 'Relatórios',
  HISTORICO: 'Auditoria',
  SUPORTE: 'Suporte',
  PLANOS: 'Meu Plano',
};

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  plan,
  periodFilter,
  onPeriodChange,
  displayMode,
  setDisplayMode,
}) => {
  const planLabel = plan ? PLAN_LABELS[plan] || 'Plano Free' : 'Carregando Plano...';
  const { navigate } = useRouteTransition();
  const { user, logout, refreshUser } = useAuth();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrador';
      case 'VET':
        return 'Médico Veterinário';
      case 'RECEPTIONIST':
        return 'Atendente';
      case 'CLIENT':
        return 'Cliente';
      default:
        return 'Atendente';
    }
  };

  const [profile, setProfile] = useState<ProfileDetails>({
    name: user?.name || '',
    role: getRoleLabel(user?.role),
    email: user?.email || '',
    phone: user?.phone || '',
    fotoPerfil: null,
  });

  useEffect(() => {
    if (user) {
      setProfile((prev) => ({
        ...prev,
        name: user.name,
        role: getRoleLabel(user.role),
        email: user.email,
        phone: user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    fetchFotoPerfil()
      .then((foto) => {
        if (foto) {
          setProfile((prev) => ({ ...prev, fotoPerfil: foto }));
        }
      })
      .catch(() => {
        // Silencioso — continua exibindo iniciais
      });
  }, [user?.id]);

  useEffect(() => {
    const currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    setTheme(currentTheme);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.classList.add('theme-changing');
    document.documentElement.dataset.theme = nextTheme;
    UserPreferencesRepository.setTheme(nextTheme);
    setTheme(nextTheme);
    window.setTimeout(() => {
      document.documentElement.classList.remove('theme-changing');
    }, 250);
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex min-h-[var(--vc-header-height)] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2 shadow-card backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
          {activeTab !== 'DASHBOARD' && (
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-tight text-content-strong sm:text-base">
                {TAB_TITLES[activeTab] || 'VetCare'}
              </span>
            </div>
          )}

          {/* Filtro de Período da Agenda */}
          {activeTab === 'DASHBOARD' && (
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-content-muted lg:inline-flex">
                <SlidersHorizontal size={14} weight="duotone" aria-hidden="true" />
                Visualização
              </span>
              <select
                value={periodFilter}
                onChange={(e) => onPeriodChange(e.target.value as PeriodFilter)}
                aria-label="Período da agenda"
                className="cursor-pointer rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong hover:bg-surface focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                <option value="HOJE">Hoje</option>
                <option value="SEMANA">Esta Semana</option>
                <option value="MES">Este Mês</option>
              </select>
            </div>
          )}

          {/* Alternância Cards vs Grade */}
          {activeTab === 'DASHBOARD' && (
            <div
              className="flex gap-1 rounded-xl border border-line bg-surface-raised p-1"
              role="group"
              aria-label="Modo de exibição da agenda"
            >
              <button
                type="button"
                onClick={() => setDisplayMode('CARDS')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  displayMode === 'CARDS'
                    ? 'bg-surface text-brand-text shadow-card'
                    : 'text-content-muted hover:text-content-primary'
                }`}
              >
                <SquaresFour size={15} weight={displayMode === 'CARDS' ? 'duotone' : 'regular'} />
                Cards
              </button>

              <button
                type="button"
                onClick={() => setDisplayMode('Calendario_WEEK')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  displayMode === 'Calendario_WEEK'
                    ? 'bg-surface text-brand-text shadow-card'
                    : 'text-content-muted hover:text-content-primary'
                }`}
              >
                <CalendarBlank
                  size={15}
                  weight={displayMode === 'Calendario_WEEK' ? 'duotone' : 'regular'}
                />
                Grade
              </button>
            </div>
          )}
        </div>

        {/* Perfil & Menu Rápido */}
        <div className="ml-auto flex shrink-0 items-center gap-2 border-l border-line pl-3 sm:pl-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            aria-pressed={theme === 'dark'}
            title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
            className="vc-tactile flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface text-content-secondary transition-all hover:border-brand-border hover:bg-brand-subtle hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
          >
            {theme === 'light' ? (
              <Sun size={18} weight="duotone" />
            ) : (
              <Moon size={18} weight="duotone" />
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((v) => !v)}
              aria-label="Abrir menu do perfil"
              aria-haspopup="true"
              aria-expanded={isProfileMenuOpen}
              aria-controls="profile-menu"
              className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-transparent p-1 pr-2.5 transition-all hover:border-line hover:bg-surface-raised"
            >
              <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-brand bg-brand-subtle text-xs font-bold uppercase text-brand-text sm:h-9 sm:w-9 sm:text-sm">
                {profile.fotoPerfil ? (
                  <img
                    src={profile.fotoPerfil}
                    alt="Foto de perfil"
                    className="h-full w-full object-cover"
                  />
                ) : profile.name ? (
                  profile.name.slice(0, 2)
                ) : (
                  <User size={16} weight="bold" />
                )}
              </div>

              <div className="hidden text-left md:block">
                <p className="font-display text-sm font-bold leading-tight text-content-strong">
                  {profile.name || 'Carregando...'}
                </p>
                <p className="text-[11px] font-medium text-content-muted">{planLabel}</p>
              </div>

              <CaretDown size={14} weight="bold" className="text-content-muted" />
            </button>

            {isProfileMenuOpen && (
              <div
                id="profile-menu"
                className="modal-panel-enter absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-line bg-surface py-2 shadow-modal"
              >
                <div className="border-b border-line px-4 py-3">
                  <div className="mb-2 flex items-center gap-3">
                    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-brand-border bg-brand-subtle text-xs font-bold uppercase text-brand-text">
                      {profile.fotoPerfil ? (
                        <img
                          src={profile.fotoPerfil}
                          alt="Foto de perfil"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        profile.name.slice(0, 2)
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold leading-tight text-content-strong">
                        {profile.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-content-muted">{profile.email}</p>
                    </div>
                  </div>
                  <span className="inline-flex rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-[11px] font-bold text-brand-text">
                    {planLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full cursor-pointer px-4 py-2 text-left text-sm font-medium text-content-secondary transition-colors hover:bg-surface-raised hover:text-brand-text"
                >
                  Visualizar/editar perfil
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('HISTORICO');
                    setIsProfileMenuOpen(false);
                  }}
                  className="w-full cursor-pointer px-4 py-2 text-left text-sm font-medium text-content-secondary transition-colors hover:bg-surface-raised hover:text-brand-text"
                >
                  Auditoria de Atividades
                </button>

                {(plan === 'PLUS' || plan === 'PREMIUM') && (
                  <button
                    type="button"
                    onClick={() => {
                      window.open(getExportXmlUrl(), '_blank');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full cursor-pointer px-4 py-2 text-left text-sm font-medium text-content-secondary transition-colors hover:bg-surface-raised hover:text-brand-text"
                  >
                    Exportar Relatório XML
                  </button>
                )}

                <div className="mt-1 border-t border-line pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setIsLogoutDialogOpen(true);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <SignOut size={16} weight="bold" />
                    Sair
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Modal de Perfil */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        profile={profile}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={async (updatedProfile) => {
          try {
            await updateCurrentUser({
              name: updatedProfile.name,
              email: updatedProfile.email,
              phone: updatedProfile.phone,
            });
            await refreshUser();
            setProfile(updatedProfile);
            setIsProfileModalOpen(false);
          } catch (err: any) {
            console.error('[Header Profile Update Error]', err);
            throw new Error(err?.message || 'Falha ao atualizar dados do perfil');
          }
        }}
      />

      {/* Confirmação de Logout */}
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        title="Sair do sistema?"
        message="Tem certeza de que deseja sair e voltar para a página de login?"
        confirmLabel="Sair"
        cancelLabel="Continuar no sistema"
        isDestructive
        onCancel={() => setIsLogoutDialogOpen(false)}
        onConfirm={async () => {
          setIsLogoutDialogOpen(false);
          const logoutRequest = logout();
          navigate('/login', 'replace');
          await logoutRequest;
        }}
      />
    </>
  );
};
