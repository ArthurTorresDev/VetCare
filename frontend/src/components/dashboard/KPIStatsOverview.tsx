'use client';

import React from 'react';
import {
  CalendarCheck,
  Stethoscope,
  CheckCircle,
  SealCheck,
  CurrencyCircleDollar,
} from '@phosphor-icons/react';
import { AppointmentKPIStats, formatCurrencyBRL, PeriodFilter } from '@vetcare/shared';

interface KPIStatsOverviewProps {
  stats: AppointmentKPIStats;
  periodFilter: PeriodFilter;
}

export const KPIStatsOverview: React.FC<KPIStatsOverviewProps> = ({ stats, periodFilter }) => {
  const periodLabel = periodFilter === 'HOJE' ? 'hoje' : periodFilter === 'SEMANA' ? 'na semana' : periodFilter === 'MES' ? 'no mês' : 'no ano';
  const periodTitle = periodFilter === 'HOJE' ? 'Previsto hoje' : periodFilter === 'SEMANA' ? 'Previsto na semana' : periodFilter === 'MES' ? 'Previsto no mês' : 'Previsto no ano';
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
      {/* 1. Hoje */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 sm:p-3 shadow-sm hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Hoje
          </span>
          <span className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center ring-1 ring-sky-200/60">
            <CalendarCheck size={16} weight="duotone" />
          </span>
        </div>
        <p className="text-xl font-bold text-slate-800 leading-tight">{stats.totalToday}</p>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">Consultas agendadas p/ hoje</p>
      </div>

      {/* 2. Em Atendimento */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 sm:p-3 shadow-sm hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            No Consultório
          </span>
          <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center ring-1 ring-amber-200/60">
            <Stethoscope size={16} weight="duotone" />
          </span>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-xl font-bold text-slate-800 leading-tight">{stats.inProgress}</p>
          {stats.inProgress > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
          )}
        </div>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">Em atendimento no momento</p>
      </div>

      {/* 3. Confirmados */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 sm:p-3 shadow-sm hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Confirmados
          </span>
          <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-200/60">
            <CheckCircle size={16} weight="duotone" />
          </span>
        </div>
        <p className="text-xl font-bold text-slate-800 leading-tight">{stats.confirmed}</p>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">Presença confirmada</p>
      </div>

      {/* 4. Concluídos */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 sm:p-3 shadow-sm hover:border-slate-300 transition-colors">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Finalizados
          </span>
          <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center ring-1 ring-indigo-200/60">
            <SealCheck size={16} weight="duotone" />
          </span>
        </div>
        <p className="text-xl font-bold text-slate-800 leading-tight">{stats.completed}</p>
        <p className="text-[11px] text-slate-400 mt-0.5 truncate">Atendimentos concluídos</p>
      </div>

      {/* 5. Previsão de Faturamento */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-2.5 sm:p-3 shadow-sm hover:border-slate-300 transition-colors col-span-2 sm:col-span-1">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
            {periodTitle}
          </span>
          <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-200/60 shrink-0">
            <CurrencyCircleDollar size={16} weight="duotone" />
          </span>
        </div>
        <p className="text-lg font-bold text-slate-800 leading-tight">
          {formatCurrencyBRL(stats.revenueProjected)}
        </p>
        <p className="text-[11px] text-emerald-600 font-medium mt-0.5 truncate">
          {stats.occupancyRatePct}% de ocupação {periodLabel}
        </p>
      </div>
    </div>
  );
};
