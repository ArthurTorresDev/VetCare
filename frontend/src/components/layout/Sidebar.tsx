'use client';

import React from 'react';
import { CalendarCheck } from '@phosphor-icons/react/dist/csr/CalendarCheck';
import { CalendarX } from '@phosphor-icons/react/dist/csr/CalendarX';
import type { ClinicFeature } from '@vetcare/shared';
import { TabType } from '../../types/index';
import { VetCareLogo } from '../ui/VetCareLogo';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  features?: ClinicFeature[];
}

const NAV_ITEMS: [TabType, string, string][] = [
  ['DASHBOARD', 'ph-squares-four', 'Agenda'],
  ['CLIENTES', 'ph-users', 'Tutores & Pets'],
  ['SERVICOS', 'ph-stethoscope', 'Serviços'],
  ['VETERINARIOS', 'ph-user-list', 'Veterinários'],
  ['CONSULTAS_REALIZADAS', 'ph-calendar-check', 'Realizadas'],
  ['CANCELADAS', 'ph-calendar-x', 'Canceladas'],
  ['RELATORIOS', 'ph-chart-line-up', 'Relatórios'],
  ['HISTORICO', 'ph-clock-counter-clockwise', 'Auditoria'],
  ['SUPORTE', 'ph-whatsapp-logo', 'Suporte'],
  ['PLANOS', 'ph-crown', 'Meu Plano'],
];

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, features = [] }) => {
  const visibleItems = NAV_ITEMS.filter(([tab]) => {
    if (tab === 'RELATORIOS') return features.includes('XML_REPORTS');
    if (tab === 'SUPORTE') return features.includes('WHATSAPP_SUPPORT');
    return true;
  });
  return (
    <aside
      aria-label="Navegação principal"
      className="sidebar fixed inset-y-0 left-0 bg-slate-900 text-white shadow-xl flex flex-col justify-between py-6 overflow-hidden z-50"
    >
      <div>
        <VetCareLogo
          size="sidebar"
          onDarkBackground
          className="px-4 sm:px-5 mb-5"
          wordmarkClassName="sidebar-text tracking-wide"
        />

        <nav className="flex flex-col gap-1 px-2.5">
          {visibleItems.map(([tab, icon, label]) => {
            const isActive = activeTab === tab;

            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                type="button"
                title={label}
                aria-label={label}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3.5 px-3 py-2 rounded-lg transition-colors text-left ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 font-semibold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 font-medium'
                }`}
              >
                {tab === 'CONSULTAS_REALIZADAS' ? (
                  <CalendarCheck size={24} weight="regular" className="shrink-0" />
                ) : tab === 'CANCELADAS' ? (
                  <CalendarX size={24} weight="regular" className="shrink-0" />
                ) : (
                  <i className={`ph ${icon} text-2xl shrink-0`}></i>
                )}

                <span className="sidebar-text text-sm">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="px-4">
        <div
          className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center gap-3"
          title="Sistema operacional"
          role="status"
          aria-label="Sistema operacional"
        >
          <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.55)]"></span>
          <span className="sidebar-text text-xs font-medium text-slate-300">Sistema online</span>
        </div>
      </div>
    </aside>
  );
};
