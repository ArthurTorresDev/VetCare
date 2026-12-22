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
  icon: React.ComponentType<{ size?: number; weight?: 'regular' | 'fill' | 'duotone'; className?: string }>;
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
      className="sidebar fixed inset-y-0 left-0 bg-slate-950 text-white border-r border-slate-800/80 shadow-2xl flex flex-col justify-between py-5 overflow-hidden z-50"
    >
      <div className="flex flex-col min-h-0">
        <VetCareLogo
          size="sidebar"
          onDarkBackground
          className="px-4 sm:px-5 mb-6"
          wordmarkClassName="sidebar-text tracking-tight font-display"
        />

        <nav className="flex flex-col gap-4 px-2.5 overflow-y-auto no-scrollbar">
          {groups.map((group) => {
            const items = visibleItems.filter((item) => item.group === group);
            if (items.length === 0) return null;

            return (
              <div key={group} className="flex flex-col gap-1">
                <span className="sidebar-text px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-0.5">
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
                      className={`group relative w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                        isActive
                          ? 'bg-emerald-500/15 text-emerald-300 font-semibold shadow-sm ring-1 ring-emerald-500/25'
                          : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 font-medium'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-emerald-400"
                        />
                      )}
                      <Icon
                        size={20}
                        weight={isActive ? 'duotone' : 'regular'}
                        className={`shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                          isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      <span className="sidebar-text text-[13.5px] leading-none truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="px-3 pt-3 border-t border-slate-800/80">
        <div
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-3"
          title="Sistema operacional"
          role="status"
          aria-label="Sistema operacional"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
          </span>
          <div className="sidebar-text flex flex-col min-w-0">
            <span className="text-xs font-medium text-slate-200 truncate">Sistema online</span>
            <span className="text-[10px] text-slate-500 truncate">Sincronizado</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
