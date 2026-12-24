'use client';

import React from 'react';
import { AppointmentStatus, ClinicService } from '@vetcare/shared';

interface FilterToolbarProps {
  statusFilter: AppointmentStatus | 'TODOS';
  onStatusChange: (status: AppointmentStatus | 'TODOS') => void;
  serviceFilter: string;
  onServiceChange: (serviceId: string) => void;
  services: ClinicService[];
  statusCounts: Record<string, number>;
  totalCount: number;
  filteredCount: number;
  onResetFilters: () => void;
}

const STATUS_OPTIONS: { key: AppointmentStatus | 'TODOS'; label: string; icon: string }[] = [
  { key: 'TODOS', label: 'Todos', icon: 'ph-list' },
  { key: 'AGENDADO', label: 'Agendados', icon: 'ph-calendar' },
  { key: 'CONFIRMADO', label: 'Confirmados', icon: 'ph-check-circle' },
  { key: 'EM_ATENDIMENTO', label: 'No Consultório', icon: 'ph-stethoscope' },
  { key: 'CONCLUIDO', label: 'Concluídos', icon: 'ph-seal-check' },
  { key: 'CANCELADO', label: 'Cancelados', icon: 'ph-x-circle' },
];

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  statusFilter,
  onStatusChange,
  serviceFilter,
  onServiceChange,
  services = [],
  statusCounts,
  totalCount,
  filteredCount,
  onResetFilters,
}) => {
  const hasActiveFilters = statusFilter !== 'TODOS' || serviceFilter !== 'TODOS';

  return (
    <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card md:flex-row md:items-center">
      {/* Status Chips */}
      <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
        {STATUS_OPTIONS.map((opt) => {
          const isSelected = statusFilter === opt.key;
          const count = opt.key === 'TODOS' ? totalCount : statusCounts[opt.key] || 0;

          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => onStatusChange(opt.key)}
              className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                isSelected
                  ? 'bg-brand-primary text-white shadow-brand'
                  : 'border border-line bg-surface-muted text-content-secondary hover:border-brand-border hover:bg-brand-subtle hover:text-brand-text'
              }`}
            >
              <i className={`ph ${opt.icon} text-sm`} aria-hidden="true"></i>
              <span>{opt.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-surface-raised text-content-primary'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filtro por Serviço e Limpar */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <label className="whitespace-nowrap text-xs font-semibold text-content-muted">
            Serviço:
          </label>
          <select
            value={serviceFilter}
            onChange={(e) => onServiceChange(e.target.value)}
            className="cursor-pointer rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          >
            <option value="TODOS">Todos os Serviços</option>
            {(services || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <i className="ph ph-arrow-counter-clockwise" aria-hidden="true"></i> Limpar ({filteredCount} de{' '}
            {totalCount})
          </button>
        )}
      </div>
    </div>
  );
};
