'use client';

import React, { useState, useMemo } from 'react';
import {
  AppointmentDetailedView,
  PeriodFilter,
  AppointmentStatus,
  ClinicService,
  calculateAppointmentStats,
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
  const [serviceFilter, setServiceFilter] = useState<string>('TODOS');

  // Métricas do Topo
  const stats = useMemo(() => calculateAppointmentStats(appointments), [appointments]);

  // Contadores por status para as abas/chips

  // Agendamentos filtrados pelos chips de status e serviço
  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (statusFilter !== 'TODOS' && a.status !== statusFilter) return false;
      if (serviceFilter !== 'TODOS' && a.serviceId !== serviceFilter) return false;
      return true;
    });
  }, [appointments, statusFilter, serviceFilter]);

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400 font-medium flex flex-col items-center justify-center gap-3">
        <i className="ph ph-spinner animate-spin text-3xl text-emerald-500"></i>
        <span className="text-sm">Carregando compromissos e agenda da clínica...</span>
      </div>
    );
  }

  if (displayMode === 'Calendario_WEEK') {
    return (
      <div key={displayMode} className="view-mode-transition">
        <CalendarGrid gridDays={gridDays} periodFilter={periodFilter} appointmentsByDateHour={appointmentsByDateHour} holidays={holidays} onSelectAppointment={onSelectAppointment} onSelectSlot={onSelectSlot} onRequestReschedule={onRequestReschedule} />
      </div>
    );
  }

  return (
    <div key={displayMode} className="view-mode-transition">
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 mb-6 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
        <i className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" aria-hidden="true"></i>
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="Buscar por tutor, animal, procedimento ou veterinário..."
          aria-label="Pesquisar agendamentos"
          className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-9 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
        />
        {searchQuery && <button type="button" onClick={() => onSearchQueryChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer" aria-label="Limpar pesquisa"><i className="ph ph-x text-xs" aria-hidden="true"></i></button>}
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as AppointmentStatus | 'TODOS')} aria-label="Filtrar por status" className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"><option value="TODOS">Todos os status</option><option value="AGENDADO">Agendados</option><option value="CONFIRMADO">Confirmados</option><option value="EM_ATENDIMENTO">No consultório</option><option value="CONCLUIDO">Concluídos</option><option value="CANCELADO">Cancelados</option></select>
          <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)} aria-label="Filtrar por serviço" className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"><option value="TODOS">Todos os serviços</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select>
        </div>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
          <span>{searchQuery ? `${appointments.length} agendamentos encontrados` : `${appointments.length} agendamentos no período`}</span>
          <span>Filtre por tutor, pet ou serviço</span>
        </div>
      </div>
      {/* 1. Indicadores Chave de Desempenho (KPIs didáticos) */}
      <KPIStatsOverview stats={stats} />

      {/* 2. Banner Didático de Boas Práticas */}
      <DidacticTipBanner />
{/* 4. Visualização: Grade vs Cards */}
      {displayMode === 'Calendario_WEEK' ? (
        <CalendarGrid
          gridDays={gridDays}
          periodFilter={periodFilter}
          appointmentsByDateHour={appointmentsByDateHour}
          holidays={holidays}
          onSelectAppointment={onSelectAppointment}
          onSelectSlot={onSelectSlot}
          onRequestReschedule={onRequestReschedule}
        />
      ) : filteredAppointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 border-dashed p-12 text-center shadow-sm">
          <div className="w-14 h-14 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <i className="ph ph-Calendario-blank text-3xl"></i>
          </div>
          <h3 className="font-bold text-slate-700 text-base">Nenhum compromisso encontrado</h3>
          <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
            {statusFilter !== 'TODOS' || serviceFilter !== 'TODOS'
              ? 'Nenhum agendamento corresponde aos filtros selecionados. Tente limpar os filtros.'
              : 'Não há consultas cadastradas para este período. Clique abaixo para registrar o primeiro.'}
          </p>
          <div className="flex justify-center gap-2 mt-4">
            {(statusFilter !== 'TODOS' || serviceFilter !== 'TODOS') && (
              <button
                onClick={() => {
                  setStatusFilter('TODOS');
                  setServiceFilter('TODOS');
                }}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg transition-colors cursor-pointer"
              >
                Limpar Filtros
              </button>
            )}
            <button
              onClick={onOpenNewAppointmentModal}
              className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-emerald-500/20"
            >
              <i className="ph ph-plus-circle text-base"></i> Novo Agendamento
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-0 flex items-center justify-between gap-4 rounded-t-xl border border-b-0 border-slate-200/80 bg-white px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <i className="ph ph-calendar-dots text-lg" aria-hidden="true" />
              </span>
              <div>
              <h2 className="text-sm font-bold text-slate-800">
                {periodFilter === 'SEMANA' ? 'Atendimentos da semana' : periodFilter === 'HOJE' ? 'Atendimentos de hoje' : 'Atendimentos do mês'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Agendamentos previstos para o período selecionado
              </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              {filteredAppointments.length} {filteredAppointments.length === 1 ? 'atendimento' : 'atendimentos'}
            </span>
          </div>
          <div className="rounded-b-xl border border-slate-200/80 bg-slate-50/70 p-4 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredAppointments.map((appt) => (
                <AppointmentCard
                  key={appt.id}
                  appointment={appt}
                  onClick={onSelectAppointment}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
