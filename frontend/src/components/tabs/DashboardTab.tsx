'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  'rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

const FILTER_EXIT_DURATION_MS = 200;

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
    const activeAppointments = periodAppointments.filter(
      (appointment) => appointment.status !== 'CANCELADO',
    );
    const revenueProjected = activeAppointments.reduce(
      (total, appointment) => total + (appointment.servicePrice || 0),
      0,
    );
    const occupancyCapacity = Math.max(1, gridDays.length) * 12;
    const occupancyRatePct = Math.min(
      100,
      Math.round((activeAppointments.length / occupancyCapacity) * 100),
    );
    return { ...baseStats, revenueProjected, occupancyRatePct };
  }, [periodAppointments, gridDays]);

  const filteredAppointments = useMemo(
    () =>
      periodAppointments.filter(
        (appointment) =>
          (statusFilter === 'TODOS' || appointment.status === statusFilter) &&
          (serviceFilter === 'TODOS' || appointment.serviceId === serviceFilter) &&
          (!searchQuery.trim() ||
            [
              appointment.clientName,
              appointment.petName,
              appointment.serviceName,
              appointment.veterinarianName,
            ].some((value) => value.toLowerCase().includes(searchQuery.trim().toLowerCase()))),
      ),
    [periodAppointments, statusFilter, serviceFilter, searchQuery],
  );

  const [displayedAppointments, setDisplayedAppointments] = useState(filteredAppointments);
  const [exitingAppointmentIds, setExitingAppointmentIds] = useState<Set<string>>(
    () => new Set(),
  );
  const displayedAppointmentsRef = useRef(displayedAppointments);
  displayedAppointmentsRef.current = displayedAppointments;

  useEffect(() => {
    const visibleIds = new Set(filteredAppointments.map((appointment) => appointment.id));
    const currentAppointments = displayedAppointmentsRef.current;

    setDisplayedAppointments((current) => {
      const retained = current.filter((appointment) => !visibleIds.has(appointment.id));
      return [...filteredAppointments, ...retained];
    });
    setExitingAppointmentIds((current) => {
      const next = new Set(current);
      currentAppointments.forEach((appointment) => {
        if (!visibleIds.has(appointment.id)) next.add(appointment.id);
      });
      visibleIds.forEach((id) => next.delete(id));
      return next;
    });

    const exitingIds = currentAppointments
      .filter((appointment) => !visibleIds.has(appointment.id))
      .map((appointment) => appointment.id);
    if (exitingIds.length === 0) return;

    const timeout = window.setTimeout(() => {
      setDisplayedAppointments((current) =>
        current.filter((appointment) => visibleIds.has(appointment.id)),
      );
      setExitingAppointmentIds((current) => {
        const next = new Set(current);
        exitingIds.forEach((id) => next.delete(id));
        return next;
      });
    }, FILTER_EXIT_DURATION_MS);

    return () => window.clearTimeout(timeout);
  }, [filteredAppointments]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== 'TODOS' || serviceFilter !== 'TODOS';
  const resetFilters = () => {
    onSearchQueryChange('');
    setStatusFilter('TODOS');
    setServiceFilter('TODOS');
  };

  if (loading) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface text-center text-content-muted shadow-card">
        <i className="ph ph-spinner animate-spin text-3xl text-brand" aria-hidden="true" />
        <span className="text-sm font-medium">Carregando compromissos e agenda da clínica...</span>
      </div>
    );
  }

  const periodLabel = periodFilter === 'SEMANA' ? 'semana' : periodFilter === 'HOJE' ? 'hoje' : 'mês';

  return (
    <div
      className={`view-mode-transition ${
        displayMode === 'Calendario_WEEK' ? 'flex min-h-0 flex-1 flex-col gap-3' : 'space-y-4'
      }`}
      key={displayMode}
    >
      {displayMode === 'CARDS' && (
        <section className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
                <i className="ph ph-calendar-dots text-xl" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
                  Agendamentos e atendimentos
                </h2>
                <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
                  Organize os compromissos por período, status e serviço.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
              <span className="hidden rounded-full border border-brand-border bg-brand-subtle px-3 py-1 text-xs font-bold text-brand-text sm:inline-flex">
                {periodAppointments.length}{' '}
                {periodAppointments.length === 1 ? 'agendamento' : 'agendamentos'} ({periodLabel})
              </span>
              <button
                type="button"
                onClick={onOpenNewAppointmentModal}
                className="vc-tactile inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
              >
                <i className="ph ph-calendar-plus text-base" aria-hidden="true" />
                Novo Agendamento
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 border-t border-line pt-4 xl:flex-row">
            <div className="relative min-w-0 flex-1">
              <i
                className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-content-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Buscar por tutor, pet, procedimento ou veterinário..."
                aria-label="Pesquisar agendamentos"
                className="w-full rounded-xl border border-line bg-surface-muted py-2.5 pl-10 pr-9 text-xs text-content-primary placeholder:text-content-muted transition-all hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Limpar pesquisa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-content-muted hover:text-content-primary"
                >
                  <i className="ph ph-x text-xs" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as AppointmentStatus | 'TODOS')}
                aria-label="Filtrar por status"
                className={inputClassName}
              >
                <option value="TODOS">Todos os status</option>
                <option value="AGENDADO">Agendados</option>
                <option value="CONFIRMADO">Confirmados</option>
                <option value="EM_ATENDIMENTO">Em atendimento</option>
                <option value="CONCLUIDO">Concluídos</option>
                <option value="CANCELADO">Cancelados</option>
              </select>
              <select
                value={serviceFilter}
                onChange={(event) => setServiceFilter(event.target.value)}
                aria-label="Filtrar por serviço"
                className={inputClassName}
              >
                <option value="TODOS">Todos os serviços</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised"
                >
                  <i className="ph ph-funnel-x text-sm" aria-hidden="true" />
                  Limpar filtros
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-content-muted">
            <span>
              {filteredAppointments.length === 0
                ? 'Nenhum registro encontrado'
                : `Mostrando ${filteredAppointments.length} de ${periodAppointments.length} agendamentos`}
              {hasActiveFilters && ' · filtros aplicados'}
            </span>
            <span>Período: {periodLabel}</span>
          </div>
        </section>
      )}

      {displayMode === 'CARDS' ? (
        <>
          <KPIStatsOverview stats={stats} periodFilter={periodFilter} />
          <div className="hidden 2xl:block">
            <DidacticTipBanner />
          </div>
          {displayedAppointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
                <i className="ph ph-calendar-blank text-2xl" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-bold text-content-strong">
                Nenhum agendamento encontrado
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-content-secondary">
                {hasActiveFilters
                  ? 'Ajuste os termos da busca ou os filtros para ver outros atendimentos.'
                  : 'Não há consultas cadastradas para este período. Você pode criar o primeiro agendamento agora.'}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2 text-xs font-bold text-content-primary transition-colors hover:bg-surface-raised"
                  >
                    Limpar filtros
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenNewAppointmentModal}
                  className="vc-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover"
                >
                  <i className="ph ph-calendar-plus text-base" aria-hidden="true" />
                  Novo Agendamento
                </button>
              </div>
            </div>
          ) : (
            <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
              <div className="flex flex-col justify-between gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                    <i className="ph ph-calendar-dots text-lg" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-display text-base font-bold text-content-strong">
                      Atendimentos de {periodLabel}
                    </h2>
                    <p className="mt-0.5 text-xs text-content-secondary">
                      Agendamentos previstos para o período selecionado
                    </p>
                  </div>
                </div>
                <span className="w-fit rounded-full border border-brand-border bg-brand-subtle px-3 py-1 text-xs font-bold text-brand-text">
                  {filteredAppointments.length}{' '}
                  {filteredAppointments.length === 1 ? 'atendimento' : 'atendimentos'}
                </span>
              </div>
              <div className="bg-surface-canvas p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {displayedAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className={
                        exitingAppointmentIds.has(appointment.id)
                          ? 'appointment-filter-exit'
                          : 'appointment-filter-enter'
                      }
                      aria-hidden={exitingAppointmentIds.has(appointment.id) || undefined}
                    >
                      <AppointmentCard appointment={appointment} onClick={onSelectAppointment} />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-content-secondary">
              Clique em um horário vazio para agendar ou arraste um atendimento para remarcar.
            </p>
            <div className="flex items-center gap-2.5">
              <span className="hidden rounded-full border border-brand-border bg-brand-subtle px-3 py-1 text-[11px] font-bold text-brand-text sm:inline-flex">
                {periodAppointments.length}{' '}
                {periodAppointments.length === 1 ? 'atendimento' : 'atendimentos'} ({periodLabel})
              </span>
              <button
                type="button"
                onClick={onOpenNewAppointmentModal}
                className="vc-tactile inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-2 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover"
              >
                <i className="ph ph-calendar-plus text-sm" aria-hidden="true" />
                Novo Agendamento
              </button>
            </div>
          </div>
          <CalendarGrid
            gridDays={gridDays}
            periodFilter={periodFilter}
            appointmentsByDateHour={appointmentsByDateHour}
            holidays={holidays}
            onSelectAppointment={onSelectAppointment}
            onSelectSlot={onSelectSlot}
            onRequestReschedule={onRequestReschedule}
          />
        </div>
      )}
    </div>
  );
};
