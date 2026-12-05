'use client';

import React, { useMemo, useState } from 'react';
import {
  AppointmentDetailedView,
  PeriodFilter,
  AppointmentStatus,
  ClinicService,
  calculateAppointmentStats,
  toLocalDateISO,
} from '@vetcare/shared';
import { DisplayMode } from '../../types/index';
import { AppointmentCard } from '../dashboard/AppointmentCard';
import { CalendarGrid } from '../dashboard/CalendarGrid';
import { KPIStatsOverview } from '../dashboard/KPIStatsOverview';
import { DidacticTipBanner } from '../dashboard/DidacticTipBanner';
import { HolidayItem } from '../../services/holiday.service';

interface DashboardTabProps {
  loading: boolean;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  displayMode: DisplayMode;
  appointments: AppointmentDetailedView[];
  services: ClinicService[];
  gridDays: Date[];
  periodFilter: PeriodFilter;
  appointmentsByDateHour: Map<string, AppointmentDetailedView[]>;
  holidays?: HolidayItem[];
  onSelectAppointment: (appt: AppointmentDetailedView) => void;
  onSelectSlot: (dateIso: string, hourString: string) => void;
  onRequestReschedule?: (
    appt: AppointmentDetailedView,
    targetDateIso: string,
    targetHourString: string,
  ) => void;
  onOpenNewAppointmentModal: () => void;
}

const inputClassName =
  'rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';

export const DashboardTab: React.FC<DashboardTabProps> = ({
  loading,
  searchQuery,
  onSearchQueryChange,
  displayMode,
  appointments,
  services,
  gridDays,
  periodFilter,
  appointmentsByDateHour,
  holidays = [],
  onSelectAppointment,
  onSelectSlot,
  onRequestReschedule,
  onOpenNewAppointmentModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | 'TODOS'>('TODOS');
  const [serviceFilter, setServiceFilter] = useState('TODOS');

  const periodAppointments = useMemo(() => {
    const visibleDays = new Set(gridDays.map(toLocalDateISO));
    return appointments.filter((appointment) =>
      visibleDays.has(toLocalDateISO(new Date(appointment.startTime))),
    );
  }, [appointments, gridDays]);

  const stats = useMemo(() => {
    const baseStats = calculateAppointmentStats(periodAppointments);
    const activeAppointments = periodAppointments.filter((appointment) => appointment.status !== 'CANCELADO');
    const revenueProjected = activeAppointments.reduce((total, appointment) => total + (appointment.servicePrice || 0), 0);
    const occupancyCapacity = Math.max(1, gridDays.length) * 12;
    const occupancyRatePct = Math.min(100, Math.round((activeAppointments.length / occupancyCapacity) * 100));
    return { ...baseStats, revenueProjected, occupancyRatePct };
  }, [periodAppointments, gridDays]);

  const filteredAppointments = useMemo(
    () => periodAppointments.filter((appointment) =>
      (statusFilter === 'TODOS' || appointment.status === statusFilter) &&
      (serviceFilter === 'TODOS' || appointment.serviceId === serviceFilter),
    ),
    [periodAppointments, statusFilter, serviceFilter],
  );

  const hasActiveFilters = Boolean(searchQuery.trim()) || statusFilter !== 'TODOS' || serviceFilter !== 'TODOS';
  const resetFilters = () => {
    onSearchQueryChange('');
    setStatusFilter('TODOS');
    setServiceFilter('TODOS');
  };

  if (loading) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-white text-center text-slate-400 shadow-sm">
        <i className="ph ph-spinner animate-spin text-3xl text-emerald-500" aria-hidden="true" />
        <span className="text-sm">Carregando compromissos e agenda da clínica...</span>
      </div>
    );
  }

  const periodLabel = periodFilter === 'SEMANA' ? 'semana' : periodFilter === 'HOJE' ? 'hoje' : 'mês';

  return (
    <div className="view-mode-transition space-y-4" key={displayMode}>
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm md:flex-row md:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
            <i className="ph ph-calendar-dots text-lg text-emerald-600" aria-hidden="true" />
            Acompanhe os agendamentos e atendimentos
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Consulte a agenda da clínica e organize os compromissos por período, status e serviço.
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block text-xs font-bold text-slate-700">
              {periodAppointments.length} {periodAppointments.length === 1 ? 'agendamento' : 'agendamentos'}
            </span>
            <span className="text-[11px] text-slate-400">no período selecionado</span>
          </div>
          <button
            type="button"
            onClick={onOpenNewAppointmentModal}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
          >
            <i className="ph ph-calendar-plus text-base" aria-hidden="true" /> Novo Agendamento
          </button>
        </div>
      </section>

      {displayMode === 'CARDS' && (
        <section className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 xl:flex-row">
            <div className="relative min-w-0 flex-1">
              <i className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Buscar por tutor, pet, procedimento ou veterinário..."
                aria-label="Pesquisar agendamentos"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-xs text-slate-700 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {searchQuery && (
                <button type="button" onClick={() => onSearchQueryChange('')} aria-label="Limpar pesquisa" className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600">
                  <i className="ph ph-x text-xs" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as AppointmentStatus | 'TODOS')} aria-label="Filtrar por status" className={inputClassName}>
                <option value="TODOS">Todos os status</option>
                <option value="AGENDADO">Agendados</option>
                <option value="CONFIRMADO">Confirmados</option>
                <option value="EM_ATENDIMENTO">Em atendimento</option>
                <option value="CONCLUIDO">Concluídos</option>
                <option value="CANCELADO">Cancelados</option>
              </select>
              <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)} aria-label="Filtrar por serviço" className={inputClassName}>
                <option value="TODOS">Todos os serviços</option>
                {services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}
              </select>
              {hasActiveFilters && (
                <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100">
                  <i className="ph ph-funnel-x text-sm" aria-hidden="true" /> Limpar filtros
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <span>
              {filteredAppointments.length === 0 ? 'Nenhum registro encontrado' : `Mostrando ${filteredAppointments.length} de ${periodAppointments.length} agendamentos`}
              {hasActiveFilters && ' · filtros aplicados'}
            </span>
            <span>Período: {periodLabel}</span>
          </div>
        </section>
      )}

      {displayMode === 'CARDS' ? (
        <>
          <KPIStatsOverview stats={stats} periodFilter={periodFilter} />
          <div className="hidden 2xl:block"><DidacticTipBanner /></div>
          {filteredAppointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center shadow-sm sm:p-12">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <i className="ph ph-calendar-blank text-2xl" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-slate-700">Nenhum agendamento encontrado</h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
                {hasActiveFilters ? 'Ajuste os termos da busca ou os filtros para ver outros atendimentos.' : 'Não há consultas cadastradas para este período. Você pode criar o primeiro agendamento agora.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {hasActiveFilters && <button type="button" onClick={resetFilters} className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200">Limpar filtros</button>}
                <button type="button" onClick={onOpenNewAppointmentModal} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600">
                  <i className="ph ph-calendar-plus text-base" aria-hidden="true" /> Novo Agendamento
                </button>
              </div>
            </div>
          ) : (
            <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><i className="ph ph-calendar-dots text-lg" aria-hidden="true" /></span>
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">Atendimentos de {periodLabel}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Agendamentos previstos para o período selecionado</p>
                  </div>
                </div>
                <span className="w-fit rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  {filteredAppointments.length} {filteredAppointments.length === 1 ? 'atendimento' : 'atendimentos'}
                </span>
              </div>
              <div className="bg-slate-50/70 p-4">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredAppointments.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} onClick={onSelectAppointment} />)}
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-3 border-b border-slate-100 pb-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><i className="ph ph-calendar text-lg" aria-hidden="true" /></span>
            <div>
              <h2 className="text-sm font-bold text-slate-800">Agenda da clínica</h2>
              <p className="mt-0.5 text-xs text-slate-500">Selecione um horário para criar um agendamento ou abra um atendimento existente.</p>
            </div>
          </div>
          <CalendarGrid gridDays={gridDays} periodFilter={periodFilter} appointmentsByDateHour={appointmentsByDateHour} holidays={holidays} onSelectAppointment={onSelectAppointment} onSelectSlot={onSelectSlot} onRequestReschedule={onRequestReschedule} />
        </section>
      )}
    </div>
  );
};
