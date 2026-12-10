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
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    badgeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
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
      className={`rounded-xl border border-l-4 ${
        isCancelled
          ? 'border-slate-200 border-l-slate-300 bg-slate-50/75 opacity-75'
          : isCompleted
            ? `border-emerald-200/80 ${style.borderLeft} bg-emerald-50/20`
            : `border-slate-100 ${style.borderLeft} bg-white`
      } p-3 flex flex-col justify-between shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
    >
      <div>
        <div className="flex justify-between items-start gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold ${statusInfo.badgeClass}`}
            >
              {statusInfo.pulse ? (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              ) : (
                <i className={`ph ${statusInfo.icon} text-xs`}></i>
              )}
              {statusInfo.label}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${style.badgeBg} ${style.badgeText} text-[10px] font-medium`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`}></span>
              {categoryLabel}
            </span>
          </div>
          <div className="text-right shrink-0">
            <p className="text-xs font-bold text-slate-700 tabular-nums">
              {formatTimeBR(appointment.startTime)}
            </p>
            <p className="text-[10px] text-slate-400 font-medium">
              {formatDateBR(appointment.startTime)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mb-2">
          <div
            className={`w-8 h-8 rounded-full ${
              isCancelled ? 'bg-slate-200 text-slate-500' : `${style.iconBg} ${style.iconText}`
            } flex items-center justify-center shrink-0`}
          >
            <i className={`ph-fill ${petIcon} text-base`}></i>
          </div>
          <div className="min-w-0">
            <h3
              className={`font-bold text-sm leading-tight truncate ${
                isCancelled ? 'text-slate-500 line-through' : 'text-slate-800'
              }`}
            >
              {appointment.petName}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {appointment.petSpecies} &bull; {appointment.petBreed}
            </p>
          </div>
        </div>

        {appointment.serviceCategory === 'CIRURGIA' ? (
          <div
            className={`${style.bannerBg} text-[11px] px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 mb-2 font-medium truncate`}
          >
            <i className="ph ph-scissors text-xs shrink-0"></i> <span className="truncate">{appointment.serviceName}</span>
          </div>
        ) : (
          <p className="text-[11px] text-slate-500 italic mb-2 truncate">{appointment.serviceName}</p>
        )}

        {appointment.googleEventId && (
          <div className="flex items-center gap-1 text-[10px] text-emerald-600 font-medium mb-2">
            <i className="ph ph-calendar-check text-xs"></i>
            <span>Google Agenda Sincronizado</span>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium truncate max-w-[170px]">
          <i className="ph ph-user-circle text-base shrink-0"></i> {appointment.clientName}
        </div>
        <span
          className={`text-sm font-bold ${
            isCancelled ? 'text-slate-400 line-through' : 'text-slate-700'
          }`}
        >
          {formatCurrencyBRL(appointment.servicePrice)}
        </span>
      </div>
    </div>
  );
};
