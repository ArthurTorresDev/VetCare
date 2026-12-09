'use client';

import React from 'react';
import {
  AppointmentDetailedView,
  PeriodFilter,
  formatDateBR,
  formatTimeBR,
  getPetIcon,
  getServiceStyleClass,
  toLocalDateISO,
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
  const timeColWidth = isDayView ? 'clamp(56px, 6vw, 74px)' : 'clamp(50px, 4.5vw, 68px)';
  const dayColMinWidth = isDayView ? '240px' : '112px';
  const gridCols = `${timeColWidth} repeat(${Math.max(1, gridDays.length)}, minmax(${dayColMinWidth}, 1fr))`;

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
        const dateIso = toLocalDateISO(new Date(appt.startTime));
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
    const weekCount = Math.max(1, Math.ceil((totalCells + trailingEmptyCount) / 7));

    const monthLabel = firstDay.toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });

    return (
      <div className="flex-1 min-h-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Barra de título do Mês */}
        <div className="px-4 py-2 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
              <i className="ph-fill ph-calendar-blank text-sm"></i>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h3 className="text-sm font-bold text-slate-800 capitalize">{monthLabel}</h3>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Clique em um dia para agendar ou arraste um atendimento para remarcar.
              </p>
            </div>
          </div>
        </div>

        {/* Cabeçalho dos dias da semana */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/90 text-center shrink-0">
          {WEEKDAY_HEADERS.map((wd) => (
            <div
              key={wd}
              className="py-1.5 text-[11px] font-bold tracking-wider text-slate-500 border-r border-slate-200 last:border-r-0"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Células do calendário mensal */}
        <div
          className="flex-1 min-h-0 grid grid-cols-7 overflow-hidden"
          style={{ gridTemplateRows: `repeat(${weekCount}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
            <div
              key={`lead-${idx}`}
              className="min-h-0 border-b border-r border-slate-100 bg-slate-50/40"
            />
          ))}

          {gridDays.map((d) => {
            const dateIso = toLocalDateISO(d);
            const isToday = d.toDateString() === new Date().toDateString();
            const holiday = holidayMap.get(dateIso);
            const dayAppts = appointmentsByDate.get(dateIso) ?? [];
            const isDragOver = dragOverSlot === dateIso;
            const originDateIso = draggedAppointment
              ? toLocalDateISO(new Date(draggedAppointment.startTime))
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
                  const origDateIso = toLocalDateISO(orig);
                  if (origDateIso === dateIso) return;

                  const origHour = `${String(orig.getHours()).padStart(2, '0')}:00`;
                  onRequestReschedule(dropped, dateIso, origHour);
                }}
                className={`min-h-0 border-b border-r border-slate-100 p-1.5 transition-all cursor-pointer flex flex-col gap-1 overflow-hidden group ${isDragOver && !isOriginDay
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
                <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-1 pr-0.5">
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
              className="min-h-0 border-b border-r border-slate-100 bg-slate-50/40"
            />
          ))}
        </div>
      </div>
    );
  }

  // ─── VISUALIZAÇÕES HOJE / SEMANA / ANO ─────────────────────────────────────
  return (
    <div className="flex-1 min-h-0 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden">
        <div className="flex-1 min-h-0 flex flex-col min-w-full w-fit sm:w-full">
          {/* Cabeçalho de dias */}
          <div
            className="grid border-b border-slate-200 bg-slate-50/80 text-center shrink-0"
            style={{ gridTemplateColumns: gridCols }}
          >
            <div className="py-2 text-[10px] font-bold tracking-wider text-slate-400 border-r border-slate-200 flex items-center justify-center">
              HORA
            </div>
            {gridDays.map((d, i) => {
              const isToday = d.toDateString() === new Date().toDateString();
              const dateIso = toLocalDateISO(d);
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
                  className={`${isDayView ? 'py-2 px-3' : 'py-1.5 px-2'} border-r border-slate-200 last:border-r-0 relative transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 ${holiday
                    ? 'bg-amber-100/40 hover:bg-amber-100/60'
                    : isToday
                      ? 'bg-emerald-500/10'
                      : ''
                    }`}
                  title={holiday ? `Feriado Nacional: ${holiday.name}` : undefined}
                >
                  {isDayView ? (
                    <div className="flex items-center justify-between gap-3 text-left max-w-4xl mx-auto">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center justify-center text-sm font-bold w-8 h-8 rounded-full shrink-0 ${isToday
                            ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                            : 'bg-slate-200 text-slate-700'
                            }`}
                        >
                          {d.getDate()}
                        </span>
                        <div>
                          <span className="block text-xs sm:text-sm font-bold text-slate-800 capitalize leading-tight">
                            {d.toLocaleDateString('pt-BR', {
                              weekday: 'long',
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {isToday ? 'Agenda de hoje' : 'Visualização diária'} •{' '}
                            {dayCount === 0
                              ? 'Nenhum agendamento'
                              : `${dayCount} ${dayCount === 1 ? 'agendamento' : 'agendamentos'}`}
                          </span>
                        </div>
                      </div>
                      {holiday && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-200/70 px-2.5 py-0.5 rounded-full">
                          <i className="ph-fill ph-flag-banner text-amber-600"></i>
                          {holiday.name}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center leading-tight">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          {periodFilter === 'ANO'
                            ? d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
                            : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
                        </span>
                        {periodFilter !== 'ANO' && (
                          <span
                            className={`inline-flex items-center justify-center text-xs font-bold ${isToday
                              ? 'bg-emerald-500 text-white w-5 h-5 rounded-full shadow-xs'
                              : 'text-slate-800'
                              }`}
                          >
                            {d.getDate()}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium mt-0.5">
                        {periodFilter === 'ANO' ? d.getFullYear() : formatDateBR(d)}
                      </span>
                      {holiday && (
                        <div className="mt-0.5 px-1 max-w-full">
                          <span
                            className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-800 bg-amber-200/70 px-1.5 py-0.2 rounded truncate max-w-full"
                            title={holiday.name}
                          >
                            <i className="ph-fill ph-flag-banner text-[9px] text-amber-600"></i>
                            <span className="truncate">{holiday.name}</span>
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Grade de horários com slots interativos — altura 100% controlada pelo espaço disponível, sem scroll vertical */}
          <div
            className="grid flex-1 min-h-0 overflow-hidden"
            style={{
              gridTemplateRows: `repeat(${CLINIC_HOURS.length}, minmax(0, 1fr))`,
            }}
          >
            {CLINIC_HOURS.map((hour) => {
              const hourNum = parseInt(hour.split(':')[0], 10);
              return (
                <div
                  key={hour}
                  className="grid min-h-0 border-b border-slate-100 last:border-b-0"
                  style={{ gridTemplateColumns: gridCols }}
                >
                  <div className="px-2 py-0.5 border-r border-slate-200 text-right text-[11px] font-semibold tabular-nums text-slate-400 bg-slate-50/40 flex items-center justify-end select-none">
                    {hour}
                  </div>
                  {gridDays.map((d, colIdx) => {
                    const dateIso = toLocalDateISO(d);
                    const holiday = holidayMap.get(dateIso);
                    const slotKey = `${dateIso}_${hourNum}`;
                    const cellAppts = appointmentsByDateHour.get(slotKey) ?? [];
                    const isDragOver = dragOverSlot === slotKey;

                    const isOriginSlot =
                      draggedAppointment &&
                      (() => {
                        const orig = new Date(draggedAppointment.startTime);
                        return toLocalDateISO(orig) === dateIso && orig.getHours() === hourNum;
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
                            toLocalDateISO(orig) === dateIso && orig.getHours() === hourNum;
                          if (sameSlot) return;

                          onRequestReschedule(dropped, dateIso, hour);
                        }}
                        className={`border-r border-slate-100 last:border-r-0 p-0.5 sm:p-1 transition-all cursor-pointer relative group min-h-0 flex flex-col justify-center overflow-hidden ${isDragOver && !isOriginSlot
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
                          <div className="rounded border border-dashed border-emerald-500 bg-emerald-100/70 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 text-center pointer-events-none truncate">
                            Soltar ({hour})
                          </div>
                        )}

                        {isDayView && cellAppts.length === 0 && !isDragOver && (
                          <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                            <span className="text-[11px] font-medium text-emerald-600/80 flex items-center gap-1">
                              <i className="ph-bold ph-plus-circle"></i>
                              Agendar às {hour}
                            </span>
                          </div>
                        )}

                        {cellAppts.length > 0 && (
                          <div
                            className={`flex h-full min-h-0 w-full overflow-hidden ${
                              cellAppts.length > 1 && !isDayView
                                ? 'flex-row gap-0.5'
                                : 'flex-col gap-0.5'
                            }`}
                          >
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
                                    `${formatTimeBR(a.startTime)} • ${a.petName} (${a.serviceName}) - Tutor: ${a.clientName}` +
                                    (isDraggable
                                      ? ' • Clique para detalhes ou arraste para remarcar'
                                      : isCancelled
                                        ? ' [CANCELADO]'
                                        : '')
                                  }
                                  className={`flex-1 min-w-0 min-h-0 flex flex-col justify-center rounded-md ${
                                    isDayView ? 'px-2.5 py-0.5' : 'px-1.5 py-0.5'
                                  } text-xs border border-l-[3px] overflow-hidden ${
                                    isCancelled
                                      ? 'bg-rose-50/70 border-rose-200 border-l-rose-400 text-rose-800 opacity-75'
                                      : style.bannerBg
                                  } shadow-xs hover:shadow-sm transition-all ${
                                    isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                                  } ${isBeingDragged ? 'opacity-45 scale-[0.98]' : ''}`}
                                >
                                  {isDayView ? (
                                    <div className="flex items-center justify-between gap-2 min-w-0">
                                      <div className="flex items-center gap-2 min-w-0">
                                        {isDraggable && (
                                          <i
                                            className="ph ph-dots-six-vertical text-xs opacity-60 shrink-0"
                                            aria-hidden="true"
                                          ></i>
                                        )}
                                        <div className="w-6 h-6 rounded-full bg-white/80 flex items-center justify-center text-xs shrink-0">
                                          <i className={`ph-fill ${getPetIcon(a.petSpecies)}`}></i>
                                        </div>
                                        <span className={`font-bold text-xs truncate ${isCancelled ? 'line-through' : ''}`}>
                                          {a.petName}
                                        </span>
                                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-white/75 truncate hidden sm:inline">
                                          {a.serviceName}
                                        </span>
                                        <span className="text-[11px] opacity-80 truncate hidden md:inline">
                                          • {a.clientName} ({a.veterinarianName})
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span
                                          className="text-[10px] font-bold px-2 py-0.2 rounded-full border"
                                          style={{
                                            backgroundColor: statusCfg.bg,
                                            color: statusCfg.text,
                                            borderColor: statusCfg.border,
                                          }}
                                        >
                                          {statusCfg.label}
                                        </span>
                                        <span className="text-[11px] font-extrabold bg-white/80 px-2 py-0.2 rounded tabular-nums">
                                          {formatTimeBR(a.startTime)}–{formatTimeBR(a.endTime)}
                                        </span>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="min-w-0 leading-tight">
                                      <div className="font-bold flex items-center justify-between gap-1 min-w-0">
                                        <span className="flex items-center gap-1 min-w-0">
                                          <i className={`ph-fill ${getPetIcon(a.petSpecies)} text-[10px] shrink-0`}></i>
                                          <span className={`truncate text-[11px] ${isCancelled ? 'line-through' : ''}`}>
                                            {a.petName}
                                          </span>
                                        </span>
                                        <span className="text-[9.5px] font-bold opacity-85 tabular-nums shrink-0">
                                          {formatTimeBR(a.startTime)}
                                        </span>
                                      </div>
                                      <div className="text-[9.5px] truncate opacity-85 font-medium flex items-center justify-between gap-1">
                                        <span className="truncate">{a.serviceName}</span>
                                        {isCancelled && (
                                          <span className="text-[8.5px] font-bold uppercase text-rose-600 shrink-0">
                                            Canc.
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
