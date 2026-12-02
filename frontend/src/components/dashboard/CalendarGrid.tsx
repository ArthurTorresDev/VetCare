'use client';

import React from 'react';
import {
  AppointmentDetailedView,
  PeriodFilter,
  formatDateBR,
  formatTimeBR,
  getPetIcon,
  getServiceStyleClass,
} from '@vetcare/shared';
import { APPOINTMENT_STATUS_CONFIG, CLINIC_HOURS } from '@vetcare/ui';
import { HolidayItem } from '../../services/holiday.service';

export interface CalendarGridProps {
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
}

const WEEKDAY_HEADERS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  gridDays,
  periodFilter,
  appointmentsByDateHour,
  holidays = [],
  onSelectAppointment,
  onSelectSlot,
  onRequestReschedule,
}) => {
  const isDayView = periodFilter === 'HOJE';
  const isMonthView = periodFilter === 'MES';
  const gridCols = `88px repeat(${Math.max(1, gridDays.length)}, minmax(0, 1fr))`;

  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);
  const [draggedAppointment, setDraggedAppointment] =
    React.useState<AppointmentDetailedView | null>(null);
  const [dragOverSlot, setDragOverSlot] = React.useState<string | null>(null);

  // Mapeamento rápido de feriados por data ISO e data BR
  const holidayMap = React.useMemo(() => {
    const map = new Map<string, HolidayItem>();
    holidays.forEach((h) => {
      map.set(h.date, h);
      map.set(h.dateBR, h);
    });
    return map;
  }, [holidays]);

  // Agrupamento por data ISO para a visualização Mensal
  const appointmentsByDate = React.useMemo(() => {
    const map = new Map<string, AppointmentDetailedView[]>();
    appointmentsByDateHour.forEach((list) => {
      for (const appt of list) {
        const dateIso = new Date(appt.startTime).toISOString().split('T')[0];
        if (!map.has(dateIso)) map.set(dateIso, []);
        map.get(dateIso)!.push(appt);
      }
    });
    map.forEach((list) => {
      list.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    });
    return map;
  }, [appointmentsByDateHour]);

  const canDragAppointment = (a: AppointmentDetailedView) =>
    Boolean(onRequestReschedule) &&
    a.status !== 'CONCLUIDO' &&
    a.status !== 'CANCELADO' &&
    a.status !== 'NAO_COMPARECEU';

  // ─── VISUALIZAÇÃO MENSAL (Grade 7 colunas estilo calendário) ────────────────
  if (isMonthView && gridDays.length > 0) {
    const firstDay = gridDays[0];
    const leadingEmptyCount = firstDay.getDay();
    const totalCells = leadingEmptyCount + gridDays.length;
    const trailingEmptyCount = (7 - (totalCells % 7)) % 7;

    const monthLabel = firstDay.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Barra de título do Mês */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <i className="ph-fill ph-calendar-blank text-base"></i>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 capitalize">{monthLabel}</h3>
              <p className="text-[11px] text-slate-500">
                Clique em um dia para agendar ou arraste um atendimento para remarcar.
              </p>
            </div>
          </div>
        </div>

        {/* Cabeçalho dos dias da semana */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/90 text-center">
          {WEEKDAY_HEADERS.map((wd) => (
            <div
              key={wd}
              className="py-2.5 text-[11px] font-bold tracking-wider text-slate-500 border-r border-slate-200 last:border-r-0"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Células do calendário mensal */}
        <div className="grid grid-cols-7">
          {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
            <div
              key={`lead-${idx}`}
              className="min-h-[126px] border-b border-r border-slate-100 bg-slate-50/40"
            />
          ))}

          {gridDays.map((d) => {
            const dateIso = d.toISOString().split('T')[0];
            const isToday = d.toDateString() === new Date().toDateString();
            const holiday = holidayMap.get(dateIso);
            const dayAppts = appointmentsByDate.get(dateIso) ?? [];
            const isDragOver = dragOverSlot === dateIso;
            const originDateIso = draggedAppointment
              ? new Date(draggedAppointment.startTime).toISOString().split('T')[0]
              : null;
            const isOriginDay = originDateIso === dateIso;

            return (
              <div
                key={dateIso}
                data-calendar-date={dateIso}
                data-selected={selectedDate === dateIso}
                onClick={() => {
                  setSelectedDate(dateIso);
                  onSelectSlot(dateIso, '09:00');
                }}
                onDragOver={(e) => {
                  if (!draggedAppointment || !onRequestReschedule) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverSlot !== dateIso) {
                    setDragOverSlot(dateIso);
                  }
                }}
                onDragLeave={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                  if (dragOverSlot === dateIso) {
                    setDragOverSlot(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = draggedAppointment;
                  setDragOverSlot(null);
                  setDraggedAppointment(null);

                  if (!dropped || !onRequestReschedule) return;
                  const orig = new Date(dropped.startTime);
                  const origDateIso = orig.toISOString().split('T')[0];
                  if (origDateIso === dateIso) return;

                  const origHour = `${String(orig.getHours()).padStart(2, '0')}:00`;
                  onRequestReschedule(dropped, dateIso, origHour);
                }}
                className={`min-h-[126px] border-b border-r border-slate-100 p-2 transition-all cursor-pointer flex flex-col gap-1.5 group ${isDragOver && !isOriginDay
                  ? 'bg-emerald-50/90 ring-2 ring-inset ring-emerald-500'
                  : holiday
                    ? 'bg-amber-50/40 hover:bg-amber-50/80'
                    : isToday
                      ? 'bg-emerald-50/30 hover:bg-emerald-50/60'
                      : 'bg-white hover:bg-slate-50/80'
                  }`}
                title={
                  holiday
                    ? `Feriado Nacional: ${holiday.name} - Clique para agendar`
                    : `Clique para agendar em ${formatDateBR(d)}`
                }
              >
                {/* Topo da célula do dia */}
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center justify-center text-xs font-bold ${isToday
                      ? 'bg-emerald-500 text-white w-6 h-6 rounded-full shadow-sm shadow-emerald-500/30'
                      : 'text-slate-700 px-1'
                      }`}
                  >
                    {d.getDate()}
                  </span>

                  <div className="flex items-center gap-1">
                    {dayAppts.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {dayAppts.length}
                      </span>
                    )}
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity text-emerald-600 text-xs">
                      <i className="ph-bold ph-plus"></i>
                    </span>
                  </div>
                </div>

                {holiday && (
                  <div
                    className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-200/70 px-1.5 py-0.5 rounded truncate"
                    title={holiday.name}
                  >
                    <i className="ph-fill ph-flag-banner text-[10px] text-amber-600 shrink-0"></i>
                    <span className="truncate">{holiday.name}</span>
                  </div>
                )}

                {isDragOver && !isOriginDay && (
                  <div className="rounded-md border border-dashed border-emerald-500 bg-emerald-100/70 px-2 py-1 text-[10px] font-bold text-emerald-700 text-center pointer-events-none">
                    Soltar neste dia
                  </div>
                )}

                {/* Lista de agendamentos evidentes do dia */}
                <div className="flex flex-col gap-1">
                  {dayAppts.map((a) => {
                    const style = getServiceStyleClass(a.serviceCategory);
                    const isCancelled = a.status === 'CANCELADO';
                    const isDraggable = canDragAppointment(a);
                    const isBeingDragged = draggedAppointment?.id === a.id;

                    return (
                      <div
                        key={a.id}
                        draggable={isDraggable}
                        onDragStart={(e) => {
                          if (!isDraggable) return;
                          e.stopPropagation();
                          e.dataTransfer.setData('text/plain', a.id);
                          e.dataTransfer.effectAllowed = 'move';
                          setDraggedAppointment(a);
                        }}
                        onDragEnd={() => {
                          setDraggedAppointment(null);
                          setDragOverSlot(null);
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDate(dateIso);
                          onSelectAppointment(a);
                        }}
                        title={`${formatTimeBR(a.startTime)} • ${a.petName} (${a.serviceName}) - Tutor: ${a.clientName}${isCancelled ? ' [CANCELADO]' : ''}`}
                        className={`rounded-lg px-2 py-1.5 text-[11px] border-l-4 border ${isCancelled
                            ? 'bg-rose-50/70 border-rose-200 border-l-rose-400 text-rose-800 opacity-75'
                            : style.bannerBg
                          } shadow-xs hover:shadow-md transition-all ${isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                          } ${isBeingDragged ? 'opacity-45 scale-[0.98]' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="flex items-center gap-1 min-w-0">
                            <i className={`ph-fill ${getPetIcon(a.petSpecies)} text-[11px] shrink-0`}></i>
                            <span className={`truncate ${isCancelled ? 'line-through' : ''}`}>{a.petName}</span>
                          </span>
                          <span className="text-[10px] font-extrabold shrink-0 opacity-90">
                            {formatTimeBR(a.startTime)}
                          </span>
                        </div>
                        <div className="text-[10px] truncate opacity-85 font-medium flex items-center justify-between gap-1">
                          <span className="truncate">{a.serviceName}</span>
                          {isCancelled && (
                            <span className="text-[9px] font-bold uppercase text-rose-600 shrink-0">
                              Cancelado
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {Array.from({ length: trailingEmptyCount }).map((_, idx) => (
            <div
              key={`trail-${idx}`}
              className="min-h-[126px] border-b border-r border-slate-100 bg-slate-50/40"
            />
          ))}
        </div>
      </div>
    );
  }

  // ─── VISUALIZAÇÕES HOJE / SEMANA / ANO ─────────────────────────────────────
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* Cabeçalho de dias */}
      <div
        className="grid border-b border-slate-200 bg-slate-50/70 text-center sticky top-0 z-10"
        style={{ gridTemplateColumns: gridCols }}
      >
        <div className="py-3.5 text-[11px] font-bold tracking-wider text-slate-400 border-r border-slate-200 flex items-center justify-center">
          HORA
        </div>
        {gridDays.map((d, i) => {
          const isToday = d.toDateString() === new Date().toDateString();
          const dateIso = d.toISOString().split('T')[0];
          const holiday = holidayMap.get(dateIso);
          const dayCount = (appointmentsByDate.get(dateIso) ?? []).length;

          return (
            <div
              key={i}
              data-calendar-date={dateIso}
              data-selected={selectedDate === dateIso}
              role="button"
              tabIndex={0}
              aria-pressed={selectedDate === dateIso}
              onClick={() => setSelectedDate(dateIso)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setSelectedDate(dateIso);
                }
              }}
              className={`py-3 px-3 border-r border-slate-200 last:border-r-0 relative transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${holiday
                ? 'bg-amber-100/40 hover:bg-amber-100/60'
                : isToday
                  ? 'bg-emerald-500/10'
                  : ''
                }`}
              title={holiday ? `Feriado Nacional: ${holiday.name}` : undefined}
            >
              {isDayView ? (
                <div className="flex items-center justify-between gap-3 text-left max-w-4xl mx-auto">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center justify-center text-base font-bold w-10 h-10 rounded-full shrink-0 ${isToday
                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                        : 'bg-slate-200 text-slate-700'
                        }`}
                    >
                      {d.getDate()}
                    </span>
                    <div>
                      <span className="block text-sm font-bold text-slate-800 capitalize">
                        {d.toLocaleDateString('pt-BR', {
                          weekday: 'long',
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="text-xs text-slate-500">
                        {isToday ? 'Agenda de hoje' : 'Visualização diária'} •{' '}
                        {dayCount === 0
                          ? 'Nenhum agendamento'
                          : `${dayCount} ${dayCount === 1 ? 'agendamento' : 'agendamentos'}`}
                      </span>
                    </div>
                  </div>
                  {holiday && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-200/70 px-2.5 py-1 rounded-full">
                      <i className="ph-fill ph-flag-banner text-amber-600"></i>
                      {holiday.name}
                    </span>
                  )}
                </div>
              ) : (
                <>
                  <span className="block text-[11px] font-bold text-slate-500 uppercase">
                    {periodFilter === 'ANO'
                      ? d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
                      : d.toLocaleDateString('pt-BR', { weekday: 'short' })}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-medium">
                    {periodFilter === 'ANO' ? d.getFullYear() : formatDateBR(d)}
                  </span>
                  {periodFilter !== 'ANO' && (
                    <span
                      className={`inline-block mt-0.5 text-sm font-bold ${isToday
                        ? 'bg-emerald-500 text-white w-7 h-7 leading-7 rounded-full'
                        : 'text-slate-800'
                        }`}
                    >
                      {d.getDate()}
                    </span>
                  )}
                  {holiday && (
                    <div className="mt-1 px-1">
                      <span
                        className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-200/70 px-1.5 py-0.5 rounded truncate max-w-full"
                        title={holiday.name}
                      >
                        <i className="ph-fill ph-flag-banner text-[10px] text-amber-600"></i>
                        <span className="truncate">{holiday.name}</span>
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Grade de horários com slots interativos */}
      <div className="overflow-y-auto max-h-[640px]">
        {CLINIC_HOURS.map((hour) => {
          const hourNum = parseInt(hour.split(':')[0], 10);
          return (
            <div
              key={hour}
              className={`grid border-b border-slate-100 ${isDayView ? 'min-h-[82px]' : 'min-h-[72px]'}`}
              style={{ gridTemplateColumns: gridCols }}
            >
              <div className="px-3 py-2.5 border-r border-slate-200 text-right text-xs font-semibold text-slate-400 bg-slate-50/40 flex items-start justify-end">
                {hour}
              </div>
              {gridDays.map((d, colIdx) => {
                const dateIso = d.toISOString().split('T')[0];
                const holiday = holidayMap.get(dateIso);
                const slotKey = `${dateIso}_${hourNum}`;
                const cellAppts = appointmentsByDateHour.get(slotKey) ?? [];
                const isDragOver = dragOverSlot === slotKey;

                const isOriginSlot =
                  draggedAppointment &&
                  (() => {
                    const orig = new Date(draggedAppointment.startTime);
                    return orig.toISOString().split('T')[0] === dateIso && orig.getHours() === hourNum;
                  })();

                return (
                  <div
                    key={colIdx}
                    data-calendar-date={dateIso}
                    data-selected={selectedDate === dateIso}
                    onClick={() => {
                      setSelectedDate(dateIso);
                      onSelectSlot(dateIso, hour);
                    }}
                    onDragOver={(e) => {
                      if (!draggedAppointment || !onRequestReschedule) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverSlot !== slotKey) {
                        setDragOverSlot(slotKey);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                      if (dragOverSlot === slotKey) {
                        setDragOverSlot(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = draggedAppointment;
                      setDragOverSlot(null);
                      setDraggedAppointment(null);

                      if (!dropped || !onRequestReschedule) return;
                      const orig = new Date(dropped.startTime);
                      const sameSlot =
                        orig.toISOString().split('T')[0] === dateIso && orig.getHours() === hourNum;
                      if (sameSlot) return;

                      onRequestReschedule(dropped, dateIso, hour);
                    }}
                    className={`border-r border-slate-100 last:border-r-0 p-2 transition-all cursor-pointer relative group ${isDragOver && !isOriginSlot
                      ? 'bg-emerald-50/90 ring-2 ring-inset ring-emerald-500/80'
                      : holiday
                        ? 'bg-amber-50/30 hover:bg-amber-100/50'
                        : 'hover:bg-emerald-50/40'
                      }`}
                    title={
                      holiday
                        ? `Feriado Nacional: ${holiday.name} - Clique para agendar`
                        : `Clique para agendar em ${formatDateBR(d)} às ${hour}`
                    }
                  >
                    {isDragOver && !isOriginSlot && (
                      <div className="mb-1.5 rounded-md border border-dashed border-emerald-500 bg-emerald-100/60 px-2 py-1 text-[10px] font-bold text-emerald-700 text-center pointer-events-none">
                        Soltar para remarcar ({hour})
                      </div>
                    )}

                    {isDayView && cellAppts.length === 0 && !isDragOver && (
                      <div className="h-full min-h-[56px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                        <span className="text-xs font-medium text-emerald-600/80 flex items-center gap-1.5">
                          <i className="ph-bold ph-plus-circle"></i>
                          Clique para agendar às {hour}
                        </span>
                      </div>
                    )}

                    {cellAppts.map((a) => {
                      const style = getServiceStyleClass(a.serviceCategory);
                      const statusCfg = APPOINTMENT_STATUS_CONFIG[a.status];
                      const isCancelled = a.status === 'CANCELADO';
                      const isDraggable = canDragAppointment(a);
                      const isBeingDragged = draggedAppointment?.id === a.id;

                      return (
                        <div
                          key={a.id}
                          draggable={isDraggable}
                          onDragStart={(e) => {
                            if (!isDraggable) return;
                            e.stopPropagation();
                            e.dataTransfer.setData('text/plain', a.id);
                            e.dataTransfer.effectAllowed = 'move';
                            setDraggedAppointment(a);
                          }}
                          onDragEnd={() => {
                            setDraggedAppointment(null);
                            setDragOverSlot(null);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDate(dateIso);
                            onSelectAppointment(a);
                          }}
                          title={
                            isDraggable
                              ? 'Clique para detalhes ou arraste para outro dia/horário'
                              : isCancelled
                                ? 'Agendamento cancelado — clique para detalhes ou exclusão'
                                : undefined
                          }
                          className={`rounded-xl ${isDayView ? 'p-3.5' : 'p-2.5'
                            } text-xs border border-l-4 ${isCancelled
                              ? 'bg-rose-50/70 border-rose-200 border-l-rose-400 text-rose-800 opacity-75'
                              : style.bannerBg
                            } shadow-xs hover:shadow-md transition-all mb-1.5 ${isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                            } ${isBeingDragged ? 'opacity-45 scale-[0.98]' : ''}`}
                        >
                          {isDayView ? (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                {isDraggable && (
                                  <i
                                    className="ph ph-dots-six-vertical text-sm opacity-60 shrink-0"
                                    aria-hidden="true"
                                  ></i>
                                )}
                                <div className="w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-lg shrink-0 shadow-xs">
                                  <i className={`ph-fill ${getPetIcon(a.petSpecies)}`}></i>
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`font-bold text-sm truncate ${isCancelled ? 'line-through' : ''}`}>
                                      {a.petName}
                                    </span>
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/75">
                                      {a.serviceName}
                                    </span>
                                  </div>
                                  <p className="text-xs opacity-85 truncate mt-0.5">
                                    Tutor: <span className="font-semibold">{a.clientName}</span> •{' '}
                                    {a.veterinarianName}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0">
                                <span
                                  className="text-[11px] font-bold px-2.5 py-1 rounded-full border"
                                  style={{
                                    backgroundColor: statusCfg.bg,
                                    color: statusCfg.text,
                                    borderColor: statusCfg.border,
                                  }}
                                >
                                  {statusCfg.label}
                                </span>
                                <span className="text-xs font-extrabold bg-white/80 px-2.5 py-1 rounded-lg">
                                  {formatTimeBR(a.startTime)} – {formatTimeBR(a.endTime)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="font-bold flex items-center justify-between gap-1">
                                <span className="flex items-center gap-1.5 min-w-0">
                                  {isDraggable && (
                                    <i
                                      className="ph ph-dots-six-vertical text-[11px] opacity-60 shrink-0"
                                      aria-hidden="true"
                                    ></i>
                                  )}
                                  <i className={`ph-fill ${getPetIcon(a.petSpecies)} text-[11px] shrink-0`}></i>
                                  <span className={`truncate ${isCancelled ? 'line-through' : ''}`}>{a.petName}</span>
                                </span>
                                <span className="text-[10px] font-bold opacity-90 shrink-0">
                                  {formatTimeBR(a.startTime)}
                                </span>
                              </div>
                              <div className="text-[11px] truncate opacity-90 font-medium mt-0.5 flex items-center justify-between gap-1">
                                <span className="truncate">{a.serviceName}</span>
                                {isCancelled && (
                                  <span className="text-[9px] font-bold uppercase text-rose-600 shrink-0">
                                    Cancelado
                                  </span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};
