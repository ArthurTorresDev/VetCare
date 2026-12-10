'use client';

import React from 'react';
import { AppointmentDetailedView, formatDateTimeBR } from '@vetcare/shared';

interface CancelledTabProps {
  appointments: AppointmentDetailedView[];
  onSelectAppointment: (appt: AppointmentDetailedView) => void;
}

export const CancelledTab: React.FC<CancelledTabProps> = ({ appointments, onSelectAppointment }) => (
  <div className="space-y-3">
    <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm sm:flex-row sm:items-center">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
          <i className="ph ph-x-circle text-lg text-rose-600" aria-hidden="true" /> Agendamentos cancelados
        </h2>
        <p className="mt-1 text-xs text-slate-500">Consulte o histórico de cancelamentos e os detalhes de cada compromisso.</p>
      </div>
      <span className="w-fit rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
        {appointments.length} {appointments.length === 1 ? 'agendamento' : 'agendamentos'}
      </span>
    </section>

    {appointments.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center sm:p-12">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><i className="ph ph-calendar-x text-2xl" aria-hidden="true" /></div>
        <p className="text-sm font-bold text-slate-600">Nenhum agendamento cancelado registrado.</p>
        <p className="mt-1 text-xs text-slate-400">Os compromissos cancelados aparecerão aqui.</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {appointments.map((appt) => (
          <button key={appt.id} type="button" onClick={() => onSelectAppointment(appt)}
            aria-label={`Ver agendamento cancelado de ${appt.petName}, tutor ${appt.clientName}`}
            className="group rounded-xl border border-slate-200/80 border-l-4 border-l-rose-500 bg-white p-4 text-left shadow-sm transition-all hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700"><i className="ph ph-x-circle" aria-hidden="true" /> Cancelado</span>
              <span className="text-[11px] font-medium text-slate-400" title="Horário originalmente agendado">{formatDateTimeBR(appt.startTime)}</span>
            </div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-800 transition-colors group-hover:text-emerald-700"><i className="ph ph-paw-print text-slate-400" aria-hidden="true" /> {appt.petName}</h3>
            <p className="mt-0.5 text-xs text-slate-500">Tutor: {appt.clientName}</p>
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">{appt.serviceName}</p>
            <p className="mt-1 text-[11px] text-slate-400">Veterinário: {appt.veterinarianName}</p>
            <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-rose-50/60 px-2.5 py-1.5 text-[11px] font-medium text-rose-700">
              <i className="ph ph-clock-counter-clockwise text-xs shrink-0" aria-hidden="true" />
              <span>Cancelado em {formatDateTimeBR(appt.updatedAt || appt.startTime)}</span>
            </p>
          </button>
        ))}
      </div>
    )}
  </div>
);
