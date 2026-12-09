'use client';

import React from 'react';
import {
  AppointmentDetailedView,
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

export const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onClick,
}) => {
  const style = getServiceStyleClass(appointment.serviceCategory);
  const petIcon = getPetIcon(appointment.petSpecies);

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
      onClick={() => onClick(appointment)}
      className={`bg-white rounded-xl border border-slate-100 border-l-4 ${style.borderLeft} p-3 flex flex-col justify-between shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer`}
    >
      <div>
        <div className="flex justify-between items-start mb-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ${style.badgeBg} ${style.badgeText} text-[11px] font-medium`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`}></span>
            {categoryLabel}
          </span>
          <div className="text-right">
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
            className={`w-8 h-8 rounded-full ${style.iconBg} flex items-center justify-center ${style.iconText} shrink-0`}
          >
            <i className={`ph-fill ${petIcon} text-base`}></i>
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800 text-sm leading-tight truncate">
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
        <span className="text-sm font-bold text-slate-700">
          {formatCurrencyBRL(appointment.servicePrice)}
        </span>
      </div>
    </div>
  );
};
