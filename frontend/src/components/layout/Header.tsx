'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Moon, User, CaretDown, SignOut } from '@phosphor-icons/react';
import { PeriodFilter } from '@vetcare/shared';
import {
  TabType,
  DisplayMode,
} from '../../types/index';
import { getExportXmlUrl } from '../../services/appointment.service';
import {
  ProfileModal,
  ProfileDetails,
} from '../modals/ProfileModal';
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

  // Sincroniza dados do usuário sem apagar a foto já carregada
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

  // Carrega a foto de perfil do banco assim que o usuário estiver autenticado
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
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-5 lg:px-6 py-2 min-h-[var(--vc-header-height)] sticky top-0 z-40 shrink-0 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
          {/* Filtro de Período da Agenda */}
          {activeTab === 'DASHBOARD' && (
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 lg:inline-flex"><i className="ph ph-sliders-horizontal text-sm" aria-hidden="true" /> Visualização</span>
            <select
              value={periodFilter}
              onChange={(e) =>
                onPeriodChange(e.target.value as PeriodFilter)
              }
              aria-label="Período da agenda"
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer font-semibold hover:bg-white transition-colors"
            >
              <option value="HOJE">Hoje</option>
              <option value="SEMANA">Esta Semana</option>
              <option value="MES">Este Mês</option>
            </select>
            </div>
          )}

          {/* Alternância Cards vs Grade */}
          {activeTab === 'DASHBOARD' && (
            <div className="flex bg-slate-100 p-1 rounded-lg gap-1 border border-slate-200" role="group" aria-label="Modo de exibição da agenda">
              <button
                onClick={() => setDisplayMode('CARDS')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${displayMode === 'CARDS'
                  ? 'bg-white text-emerald-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                <i className="ph ph-squares-four text-base"></i>
                Cards
              </button>

              <button
                onClick={() => setDisplayMode('Calendario_WEEK')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${displayMode === 'Calendario_WEEK'
                  ? 'bg-white text-emerald-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                <i className="ph ph-calendar text-base"></i>
                Grade
              </button>
            </div>
          )}

        </div>

        {/* Perfil & Menu Rápido */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 border-l border-slate-200 pl-2 sm:pl-4">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              aria-pressed={theme === 'dark'}
              title={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 cursor-pointer"
            >
              {theme === 'light' ? <Sun size={18} weight="duotone" /> : <Moon size={18} weight="duotone" />}
            </button>

          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen((v) => !v)}
              aria-label="Abrir menu do perfil"
              aria-haspopup="true"
              aria-expanded={isProfileMenuOpen}
              aria-controls="profile-menu"
              className="flex items-center gap-2 hover:bg-slate-50 p-1 rounded-xl pr-2 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center border-2 border-emerald-500 uppercase text-xs sm:text-sm overflow-hidden">
                {profile.fotoPerfil ? (
                  <img
                    src={profile.fotoPerfil}
                    alt="Foto de perfil"
                    className="w-full h-full object-cover"
                  />
                ) : profile.name ? (
                  profile.name.slice(0, 2)
                ) : (
                  <User size={16} weight="bold" />
                )}
              </div>

              <div className="text-left hidden md:block">
                <p className="text-sm font-semibold text-slate-700 leading-tight">
                  {profile.name || 'Carregando...'}
                </p>
                <p className="text-xs text-slate-500">
                  {planLabel}
                </p>
              </div>

              <CaretDown size={14} weight="bold" className="text-slate-400" />
            </button>

            {isProfileMenuOpen && (
              <div
                id="profile-menu"
                className="absolute right-0 mt-2 w-64 bg-white border border-slate-100 rounded-xl shadow-xl py-2 z-50"
              >
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center border-2 border-emerald-400 uppercase text-xs overflow-hidden flex-shrink-0">
                      {profile.fotoPerfil ? (
                        <img src={profile.fotoPerfil} alt="Foto de perfil" className="w-full h-full object-cover" />
                      ) : (
                        profile.name.slice(0, 2)
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 leading-tight truncate">
                        {profile.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {profile.email}
                      </p>
                    </div>
                  </div>
                  <span className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[11px] font-medium border border-emerald-200">
                    {planLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-emerald-600"
                >
                  Visualizar/editar perfil
                </button>

                <button
                  onClick={() => {
                    setActiveTab('HISTORICO');
                    setIsProfileMenuOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-emerald-600"
                >
                  Auditoria de Atividades
                </button>

                {(plan === 'PLUS' || plan === 'PREMIUM') && (
                  <button
                    onClick={() => {
                      window.open(getExportXmlUrl(), '_blank');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-emerald-600"
                  >
                    Exportar Relatório XML
                  </button>
                )}

                <div className="mt-1 border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      setIsLogoutDialogOpen(true);
                    }}
                    className="w-full flex items-center gap-2 text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 transition-colors"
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
