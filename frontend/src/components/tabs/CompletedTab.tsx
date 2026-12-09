'use client';

import React from 'react';
import { AppointmentDetailedView, formatDateTimeBR, formatCurrencyBRL } from '@vetcare/shared';

interface CompletedTabProps {
  appointments: AppointmentDetailedView[];
  onSelectAppointment: (appt: AppointmentDetailedView) => void;
}

export const CompletedTab: React.FC<CompletedTabProps> = ({ appointments, onSelectAppointment }) => (
  <div className="space-y-3">
    <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm sm:flex-row sm:items-center">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
          <i className="ph ph-check-circle text-lg text-emerald-600" aria-hidden="true" /> Atendimentos concluídos
        </h2>
        <p className="mt-1 text-xs text-slate-500">Consulte os procedimentos realizados e os dados de cada atendimento.</p>
      </div>
      <span className="w-fit rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
        {appointments.length} {appointments.length === 1 ? 'atendimento' : 'atendimentos'}
      </span>
    </section>

    {appointments.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center sm:p-12">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><i className="ph ph-clipboard-text text-2xl" aria-hidden="true" /></div>
        <p className="text-sm font-bold text-slate-600">Nenhuma consulta finalizada encontrada.</p>
        <p className="mt-1 text-xs text-slate-400">Os atendimentos concluídos aparecerão aqui.</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {appointments.map((appt) => (
          <button key={appt.id} type="button" onClick={() => onSelectAppointment(appt)}
            aria-label={`Ver atendimento de ${appt.petName}, tutor ${appt.clientName}`}
            className="group rounded-xl border border-slate-200/80 border-l-4 border-l-emerald-500 bg-white p-4 text-left shadow-sm transition-all hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700"><i className="ph ph-check-circle" aria-hidden="true" /> Concluído</span>
              <span className="text-sm font-bold text-slate-700">{formatCurrencyBRL(appt.servicePrice)}</span>
            </div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-800 transition-colors group-hover:text-emerald-700"><i className="ph ph-paw-print text-slate-400" aria-hidden="true" /> {appt.petName}</h3>
            <p className="mt-0.5 text-xs text-slate-500">Tutor: {appt.clientName}</p>
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-700">{appt.serviceName}</p>
            <p className="mt-1 text-[11px] text-slate-400">{formatDateTimeBR(appt.startTime)} · {appt.veterinarianName}</p>
          </button>
        ))}
      </div>
    )}
  </div>
);
