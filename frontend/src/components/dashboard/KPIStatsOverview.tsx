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
  const periodLabel =
    periodFilter === 'HOJE'
      ? 'hoje'
      : periodFilter === 'SEMANA'
        ? 'na semana'
        : periodFilter === 'MES'
          ? 'no mês'
          : 'no ano';
  const periodTitle =
    periodFilter === 'HOJE'
      ? 'Previsto hoje'
      : periodFilter === 'SEMANA'
        ? 'Previsto na semana'
        : periodFilter === 'MES'
          ? 'Previsto no mês'
          : 'Previsto no ano';

  const items = [
    {
      label: 'Hoje',
      value: String(stats.totalToday),
      caption: 'Consultas agendadas',
      icon: CalendarCheck,
      iconClass: 'bg-sky-50 text-sky-600 ring-1 ring-sky-200/70',
      pulse: false,
      captionClass: 'text-content-muted',
      spanClass: '',
    },
    {
      label: 'No Consultório',
      value: String(stats.inProgress),
      caption: 'Em atendimento agora',
      icon: Stethoscope,
      iconClass: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/70',
      pulse: stats.inProgress > 0,
      captionClass: 'text-content-muted',
      spanClass: '',
    },
    {
      label: 'Confirmados',
      value: String(stats.confirmed),
      caption: 'Presença confirmada',
      icon: CheckCircle,
      iconClass: 'bg-brand-subtle text-brand-text ring-1 ring-brand-border',
      pulse: false,
      captionClass: 'text-content-muted',
      spanClass: '',
    },
    {
      label: 'Finalizados',
      value: String(stats.completed),
      caption: 'Atendimentos concluídos',
      icon: SealCheck,
      iconClass: 'bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70',
      pulse: false,
      captionClass: 'text-content-muted',
      spanClass: '',
    },
    {
      label: periodTitle,
      value: formatCurrencyBRL(stats.revenueProjected),
      caption: `${stats.occupancyRatePct}% de ocupação ${periodLabel}`,
      icon: CurrencyCircleDollar,
      iconClass: 'bg-brand-subtle text-brand-text ring-1 ring-brand-border',
      pulse: false,
      captionClass: 'text-brand-text font-semibold',
      spanClass: 'col-span-2 sm:col-span-1',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:border-brand-border hover:shadow-card-hover ${item.spanClass}`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-bold uppercase tracking-wider text-content-muted">
                {item.label}
              </span>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.iconClass}`}
              >
                <Icon size={18} weight="duotone" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-center gap-2">
              <p className="font-display text-2xl font-extrabold leading-tight tracking-tight text-content-strong tabular-nums">
                {item.value}
              </p>
              {item.pulse && (
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" aria-hidden="true" />
              )}
            </div>
            <p className={`mt-1 truncate text-xs ${item.captionClass}`}>{item.caption}</p>
          </div>
        );
      })}
    </div>
  );
};
