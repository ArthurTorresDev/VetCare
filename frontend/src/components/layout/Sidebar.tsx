'use client';

import React from 'react';
import {
  SquaresFour,
  Users,
  Stethoscope,
  UserList,
  Buildings,
  CalendarCheck,
  CalendarX,
  ChartLineUp,
  ClockCounterClockwise,
  WhatsappLogo,
  Crown,
} from '@phosphor-icons/react';
import type { ClinicFeature } from '@vetcare/shared';
import { TabType } from '../../types/index';
import { VetCareLogo } from '../ui/VetCareLogo';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  features?: ClinicFeature[];
}

interface NavItem {
  tab: TabType;
  label: string;
  icon: React.ComponentType<{
    size?: number;
    weight?: 'regular' | 'fill' | 'duotone';
    className?: string;
  }>;
  group: 'Operação' | 'Gestão' | 'Sistema';
}

const NAV_ITEMS: NavItem[] = [
  { tab: 'DASHBOARD', label: 'Agenda', icon: SquaresFour, group: 'Operação' },
  { tab: 'CLIENTES', label: 'Tutores & Pets', icon: Users, group: 'Operação' },
  { tab: 'SERVICOS', label: 'Serviços', icon: Stethoscope, group: 'Operação' },
  { tab: 'VETERINARIOS', label: 'Veterinários', icon: UserList, group: 'Operação' },
  { tab: 'CONSULTORIOS', label: 'Consultórios', icon: Buildings, group: 'Operação' },
  { tab: 'CONSULTAS_REALIZADAS', label: 'Realizadas', icon: CalendarCheck, group: 'Gestão' },
  { tab: 'CANCELADAS', label: 'Canceladas', icon: CalendarX, group: 'Gestão' },
  { tab: 'RELATORIOS', label: 'Relatórios', icon: ChartLineUp, group: 'Gestão' },
  { tab: 'HISTORICO', label: 'Auditoria', icon: ClockCounterClockwise, group: 'Sistema' },
  { tab: 'SUPORTE', label: 'Suporte', icon: WhatsappLogo, group: 'Sistema' },
  { tab: 'PLANOS', label: 'Meu Plano', icon: Crown, group: 'Sistema' },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, features = [] }) => {
  const visibleItems = NAV_ITEMS.filter(({ tab }) => {
    if (tab === 'RELATORIOS') return features.includes('XML_REPORTS');
    if (tab === 'SUPORTE') return features.includes('WHATSAPP_SUPPORT');
    return true;
  });

  const groups: Array<NavItem['group']> = ['Operação', 'Gestão', 'Sistema'];

  return (
    <aside
      aria-label="Navegação principal"
      className="sidebar fixed inset-y-0 left-0 z-50 flex flex-col justify-between overflow-hidden border-r border-brand-900/50 bg-[#0b261c] py-5 text-white shadow-2xl"
    >
      <div className="flex min-h-0 flex-col">
        <VetCareLogo
          size="sidebar"
          onDarkBackground
          className="mb-6 px-4 sm:px-5"
          wordmarkClassName="sidebar-text font-display tracking-tight"
        />

        <nav className="no-scrollbar flex flex-col gap-4 overflow-y-auto px-2.5">
          {groups.map((group) => {
            const items = visibleItems.filter((item) => item.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group} className="flex flex-col gap-1">
                <span className="sidebar-text mb-0.5 px-3 text-[10px] font-bold uppercase tracking-wider text-brand-300/60">
                  {group}
                </span>
                {items.map(({ tab, icon: Icon, label }) => {
                  const isActive = activeTab === tab;

                  return (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400/70 ${
                        isActive
                          ? 'bg-brand-500/20 font-bold text-brand-200 ring-1 ring-brand-400/30'
                          : 'font-medium text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-400"
                        />
                      )}
                      <Icon
                        size={20}
                        weight={isActive ? 'duotone' : 'regular'}
                        className={`shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                          isActive ? 'text-brand-300' : 'text-white/65 group-hover:text-white'
                        }`}
                      />
                      <span className="sidebar-text truncate text-[13.5px] leading-none">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 px-3 pt-3">
        <div
          className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-2.5"
          title="Sistema operacional"
          role="status"
          aria-label="Sistema operacional"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-400 shadow-[0_0_8px_rgba(69,192,139,0.7)]" />
          </span>
          <div className="sidebar-text flex min-w-0 flex-col">
            <span className="truncate text-xs font-semibold text-white/90">Sistema online</span>
            <span className="truncate text-[10px] text-white/55">Sincronizado</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
