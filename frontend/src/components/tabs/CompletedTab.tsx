'use client';

import React from 'react';
import { AppointmentDetailedView, formatDateTimeBR, formatCurrencyBRL } from '@vetcare/shared';

interface CompletedTabProps {
  appointments: AppointmentDetailedView[];
  onSelectAppointment: (appt: AppointmentDetailedView) => void;
}

export const CompletedTab: React.FC<CompletedTabProps> = ({ appointments, onSelectAppointment }) => (
  <div className="space-y-4">
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
          <i className="ph ph-check-circle text-xl" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
            Atendimentos concluídos
          </h2>
          <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
            Consulte os procedimentos realizados e os dados de cada atendimento.
          </p>
        </div>
      </div>
      <span className="w-fit rounded-full border border-brand-border bg-brand-subtle px-3.5 py-1.5 text-xs font-bold text-brand-text">
        {appointments.length} {appointments.length === 1 ? 'atendimento' : 'atendimentos'}
      </span>
    </section>

    {appointments.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
          <i className="ph ph-clipboard-text text-2xl" aria-hidden="true" />
        </div>
        <p className="font-display text-base font-bold text-content-strong">
          Nenhuma consulta finalizada encontrada.
        </p>
        <p className="mt-1 text-xs text-content-secondary">
          Os atendimentos concluídos aparecerão aqui.
        </p>
      </div>
    ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {appointments.map((appt) => (
          <button
            key={appt.id}
            type="button"
            onClick={() => onSelectAppointment(appt)}
            aria-label={`Ver atendimento de ${appt.petName}, tutor ${appt.clientName}`}
            className="vc-tactile group cursor-pointer rounded-2xl border border-line border-l-4 border-l-brand bg-surface p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-xs font-bold text-brand-text">
                <i className="ph ph-check-circle" aria-hidden="true" />
                Concluído
              </span>
              <span className="font-display text-sm font-extrabold tabular-nums text-content-strong">
                {formatCurrencyBRL(appt.servicePrice)}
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
              {formatDateTimeBR(appt.startTime)} · {appt.veterinarianName}
            </p>
          </button>
        ))}
      </div>
    )}
  </div>
);
