'use client';

import React from 'react';
import { AppointmentDetailedView, formatDateTimeBR } from '@vetcare/shared';

interface CancelledTabProps {
  appointments: AppointmentDetailedView[];
  onSelectAppointment: (appt: AppointmentDetailedView) => void;
}

export const CancelledTab: React.FC<CancelledTabProps> = ({ appointments, onSelectAppointment }) => (
  <div className="space-y-4">
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <i className="ph ph-x-circle text-xl" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
            Agendamentos cancelados
          </h2>
          <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
            Consulte o histórico de cancelamentos e os detalhes de cada compromisso.
          </p>
        </div>
      </div>
      <span className="w-fit rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700">
        {appointments.length} {appointments.length === 1 ? 'agendamento' : 'agendamentos'}
      </span>
    </section>

    {appointments.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-raised text-content-muted">
          <i className="ph ph-calendar-x text-2xl" aria-hidden="true" />
        </div>
        <p className="font-display text-base font-bold text-content-strong">
          Nenhum agendamento cancelado registrado.
        </p>
        <p className="mt-1 text-xs text-content-secondary">
          Os compromissos cancelados aparecerão aqui.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {appointments.map((appt) => (
          <button
            key={appt.id}
            type="button"
            onClick={() => onSelectAppointment(appt)}
            aria-label={`Ver agendamento cancelado de ${appt.petName}, tutor ${appt.clientName}`}
            className="vc-tactile group cursor-pointer rounded-2xl border border-line border-l-4 border-l-rose-500 bg-surface p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                <i className="ph ph-x-circle" aria-hidden="true" />
                Cancelado
              </span>
              <span
                className="text-[11px] font-medium text-content-muted"
                title="Horário originalmente agendado"
              >
                {formatDateTimeBR(appt.startTime)}
              </span>
            </div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-content-strong transition-colors group-hover:text-brand-text">
              <i className="ph ph-paw-print text-content-muted" aria-hidden="true" />
              {appt.petName}
            </h3>
            <p className="mt-0.5 text-xs text-content-secondary">Tutor: {appt.clientName}</p>
            <p className="mt-3 border-t border-line pt-3 text-xs font-bold text-content-primary">
              {appt.serviceName}
            </p>
            <p className="mt-1 text-[11px] text-content-muted">
              Veterinário: {appt.veterinarianName}
            </p>
            <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700">
              <i className="ph ph-clock-counter-clockwise shrink-0 text-xs" aria-hidden="true" />
              <span>Cancelado em {formatDateTimeBR(appt.updatedAt || appt.startTime)}</span>
            </p>
          </button>
        ))}
      </div>
    )}
  </div>
);
