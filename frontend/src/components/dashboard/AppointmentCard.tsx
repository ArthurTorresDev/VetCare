'use client';

import React from 'react';
import {
  AppointmentDetailedView,
  AppointmentStatus,
  formatDateBR,
  formatTimeBR,
  formatCurrencyBRL,
  getPetIcon,
  getServiceStyleClass,
} from '@vetcare/shared';

interface AppointmentCardProps {
  appointment: AppointmentDetailedView;
  onClick: (appt: AppointmentDetailedView) => void;
}

const STATUS_BADGE_CONFIG: Readonly<
  Record<
    AppointmentStatus,
    { label: string; icon: string; badgeClass: string; pulse?: boolean }
  >
> = {
  AGENDADO: {
    label: 'Agendado',
    icon: 'ph-clock',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  CONFIRMADO: {
    label: 'Confirmado',
    icon: 'ph-bold ph-check',
    badgeClass: 'bg-brand-subtle text-brand-text border-brand-border',
  },
  EM_ATENDIMENTO: {
    label: 'Em Atendimento',
    icon: 'ph-fill ph-stethoscope',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    pulse: true,
  },
  CONCLUIDO: {
    label: 'Atendido',
    icon: 'ph-fill ph-check-circle',
    badgeClass: 'bg-brand-primary text-white border-brand-primary shadow-xs',
  },
  CANCELADO: {
    label: 'Cancelado',
    icon: 'ph-fill ph-x-circle',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  NAO_COMPARECEU: {
    label: 'Não Compareceu',
    icon: 'ph-fill ph-user-minus',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

export const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onClick,
}) => {
  const style = getServiceStyleClass(appointment.serviceCategory);
  const petIcon = getPetIcon(appointment.petSpecies);
  const statusInfo = STATUS_BADGE_CONFIG[appointment.status] || STATUS_BADGE_CONFIG.AGENDADO;
  const isCancelled = appointment.status === 'CANCELADO';
  const isCompleted = appointment.status === 'CONCLUIDO';

  const categoryLabel =
    appointment.serviceCategory === 'CIRURGIA'
      ? 'Cirurgia'
      : appointment.serviceCategory === 'VACINA'
        ? 'Vacinação'
        : appointment.serviceCategory === 'CHECKUP'
          ? 'Checkup'
          : appointment.serviceCategory === 'RETORNO'
            ? 'Retorno'
            : appointment.serviceCategory === 'EMERGENCIA'
              ? 'Emergência'
              : 'Consulta';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(appointment)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick(appointment);
        }
      }}
      className={`vc-tactile flex cursor-pointer flex-col justify-between rounded-2xl border border-l-4 p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        isCancelled
          ? 'border-line border-l-slate-300 bg-surface-muted opacity-75'
          : isCompleted
            ? `border-brand-border ${style.borderLeft} bg-brand-subtle/30`
            : `border-line ${style.borderLeft} bg-surface hover:border-brand-border`
      }`}
    >
      <div>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusInfo.badgeClass}`}
            >
              {statusInfo.pulse ? (
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500"></span>
              ) : (
                <i className={`ph ${statusInfo.icon} text-xs`} aria-hidden="true"></i>
              )}
              {statusInfo.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badgeBg} ${style.badgeText}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`}></span>
              {categoryLabel}
            </span>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-xs font-extrabold tabular-nums text-content-strong">
              {formatTimeBR(appointment.startTime)}
            </p>
            <p className="text-[10px] font-medium text-content-muted">
              {formatDateBR(appointment.startTime)}
            </p>
          </div>
        </div>

        <div className="mb-2.5 flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isCancelled ? 'bg-surface-raised text-content-muted' : `${style.iconBg} ${style.iconText}`
            }`}
          >
            <i className={`ph-fill ${petIcon} text-base`} aria-hidden="true"></i>
          </div>
          <div className="min-w-0">
            <h3
              className={`truncate font-display text-sm font-bold leading-tight ${
                isCancelled ? 'text-content-muted line-through' : 'text-content-strong'
              }`}
            >
              {appointment.petName}
            </h3>
            <p className="mt-0.5 truncate text-xs text-content-secondary">
              {appointment.petSpecies} &bull; {appointment.petBreed}
            </p>
          </div>
        </div>

        {appointment.serviceCategory === 'CIRURGIA' ? (
          <div
            className={`${style.bannerBg} mb-2.5 flex items-center gap-1.5 truncate rounded-xl px-2.5 py-1.5 text-xs font-semibold`}
          >
            <i className="ph ph-scissors shrink-0 text-xs" aria-hidden="true"></i>
            <span className="truncate">{appointment.serviceName}</span>
          </div>
        ) : (
          <p className="mb-2.5 truncate text-xs text-content-secondary">
            {appointment.serviceName}
          </p>
        )}

        {appointment.googleEventId && (
          <div className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-brand-text">
            <i className="ph ph-calendar-check text-xs" aria-hidden="true"></i>
            <span>Google Agenda Sincronizado</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
        <div className="flex max-w-[170px] items-center gap-1.5 truncate text-xs font-medium text-content-secondary">
          <i className="ph ph-user-circle shrink-0 text-base text-content-muted" aria-hidden="true"></i>
          <span className="truncate">{appointment.clientName}</span>
        </div>
        <span
          className={`font-display text-sm font-extrabold tabular-nums ${
            isCancelled ? 'text-content-muted line-through' : 'text-content-strong'
          }`}
        >
          {formatCurrencyBRL(appointment.servicePrice)}
        </span>
      </div>
    </div>
  );
};
