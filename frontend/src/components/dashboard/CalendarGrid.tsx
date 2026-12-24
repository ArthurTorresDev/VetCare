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
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        {/* Barra de título do Mês */}
        <div className="flex shrink-0 items-center justify-between border-b border-line bg-surface-muted px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-border/60 bg-brand-subtle text-brand-text">
              <i className="ph-fill ph-calendar-blank text-sm" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h3 className="font-display text-sm font-extrabold capitalize tracking-tight text-content-strong">
                {monthLabel}
              </h3>
              <p className="hidden text-[11px] text-content-secondary sm:block">
                Clique em um dia para agendar ou arraste um atendimento para remarcar.
              </p>
            </div>
          </div>
        </div>

        {/* Cabeçalho dos dias da semana */}
        <div className="grid shrink-0 grid-cols-7 border-b border-line bg-surface-muted text-center">
          {WEEKDAY_HEADERS.map((wd) => (
            <div
              key={wd}
              className="border-r border-line py-2 text-[11px] font-bold tracking-wider text-content-muted last:border-r-0"
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Células do calendário mensal */}
        <div
          className="grid min-h-0 flex-1 grid-cols-7 overflow-hidden"
          style={{ gridTemplateRows: `repeat(${weekCount}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: leadingEmptyCount }).map((_, idx) => (
            <div
              key={`lead-${idx}`}
              className="min-h-0 border-b border-r border-line-subtle bg-surface-muted/60"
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
                className={`group flex min-h-0 cursor-pointer flex-col gap-1 overflow-hidden border-b border-r border-line-subtle p-1.5 transition-all ${
                  isDragOver && !isOriginDay
                    ? 'bg-brand-subtle ring-2 ring-inset ring-brand-primary'
                    : holiday
                      ? 'bg-amber-50/40 hover:bg-amber-50/80'
                      : isToday
                        ? 'bg-brand-subtle/40 hover:bg-brand-subtle/70'
                        : 'bg-surface hover:bg-surface-muted'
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
                    className={`inline-flex items-center justify-center text-xs font-bold tabular-nums ${
                      isToday
                        ? 'h-6 w-6 rounded-full bg-brand-primary text-white shadow-brand'
                        : 'px-1 text-content-primary'
                    }`}
                  >
                    {d.getDate()}
                  </span>

                  <div className="flex items-center gap-1">
                    {dayAppts.length > 0 && (
                      <span className="rounded-full bg-surface-raised px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-content-secondary">
                        {dayAppts.length}
                      </span>
                    )}
                    <span className="text-xs text-brand-text opacity-0 transition-opacity group-hover:opacity-100">
                      <i className="ph-bold ph-plus" aria-hidden="true" />
                    </span>
                  </div>
                </div>

                {holiday && (
                  <div
                    className="inline-flex items-center gap-1 truncate rounded-lg bg-amber-200/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-800"
                    title={holiday.name}
                  >
                    <i className="ph-fill ph-flag-banner shrink-0 text-[10px] text-amber-600" aria-hidden="true" />
                    <span className="truncate">{holiday.name}</span>
                  </div>
                )}

                {isDragOver && !isOriginDay && (
                  <div className="pointer-events-none rounded-lg border border-dashed border-brand-primary bg-brand-subtle px-2 py-1 text-center text-[10px] font-bold text-brand-text">
                    Soltar neste dia
                  </div>
                )}

                {/* Lista de agendamentos evidentes do dia */}
                <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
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
                        className={`rounded-xl border border-l-4 px-2 py-1.5 text-[11px] ${
                          isCancelled
                            ? 'border-rose-200 border-l-rose-400 bg-rose-50/70 text-rose-800 opacity-75'
                            : style.bannerBg
                        } shadow-xs transition-all hover:shadow-card-hover ${
                          isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        } ${isBeingDragged ? 'scale-[0.98] opacity-45' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold">
                          <span className="flex min-w-0 items-center gap-1">
                            <i className={`ph-fill ${getPetIcon(a.petSpecies)} shrink-0 text-[11px]`} aria-hidden="true" />
                            <span className={`truncate ${isCancelled ? 'line-through' : ''}`}>{a.petName}</span>
                          </span>
                          <span className="shrink-0 text-[10px] font-extrabold tabular-nums opacity-90">
                            {formatTimeBR(a.startTime)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 truncate text-[10px] font-medium opacity-85">
                          <span className="truncate">{a.serviceName}</span>
                          {isCancelled && (
                            <span className="shrink-0 text-[9px] font-bold uppercase text-rose-600">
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
              className="min-h-0 border-b border-r border-line-subtle bg-surface-muted/60"
            />
          ))}
        </div>
      </div>
    );
  }

  // ─── VISUALIZAÇÕES HOJE / SEMANA / ANO ─────────────────────────────────────
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex min-h-0 flex-1 flex-col overflow-x-auto overflow-y-hidden">
        <div className="flex min-h-0 w-fit min-w-full flex-1 flex-col sm:w-full">
          {/* Cabeçalho de dias */}
          <div
            className="grid shrink-0 border-b border-line bg-surface-muted text-center"
            style={{ gridTemplateColumns: gridCols }}
          >
            <div className="flex items-center justify-center border-r border-line py-2.5 text-[10px] font-bold tracking-wider text-content-muted">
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
                  className={`${
                    isDayView ? 'px-3 py-2.5' : 'px-2 py-2'
                  } relative cursor-pointer border-r border-line transition-colors last:border-r-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${
                    holiday
                      ? 'bg-amber-100/40 hover:bg-amber-100/60'
                      : isToday
                        ? 'bg-brand-subtle/70'
                        : 'hover:bg-surface-raised/60'
                  }`}
                  title={holiday ? `Feriado Nacional: ${holiday.name}` : undefined}
                >
                  {isDayView ? (
                    <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 text-left">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-display text-sm font-extrabold tabular-nums ${
                            isToday
                              ? 'bg-brand-primary text-white shadow-brand'
                              : 'bg-surface-raised text-content-primary'
                          }`}
                        >
                          {d.getDate()}
                        </span>
                        <div>
                          <span className="block font-display text-xs font-extrabold capitalize leading-tight text-content-strong sm:text-sm">
                            {d.toLocaleDateString('pt-BR', {
                              weekday: 'long',
                              day: '2-digit',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="text-[11px] text-content-secondary">
                            {isToday ? 'Agenda de hoje' : 'Visualização diária'} •{' '}
                            {dayCount === 0
                              ? 'Nenhum agendamento'
                              : `${dayCount} ${dayCount === 1 ? 'agendamento' : 'agendamentos'}`}
                          </span>
                        </div>
                      </div>
                      {holiday && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-200/70 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                          <i className="ph-fill ph-flag-banner text-amber-600" aria-hidden="true" />
                          {holiday.name}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center leading-tight">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase text-content-muted">
                          {periodFilter === 'ANO'
                            ? d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
                            : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
                        </span>
                        {periodFilter !== 'ANO' && (
                          <span
                            className={`inline-flex items-center justify-center text-xs font-bold tabular-nums ${
                              isToday
                                ? 'h-5 w-5 rounded-full bg-brand-primary text-white shadow-brand'
                                : 'font-display font-extrabold text-content-strong'
                            }`}
                          >
                            {d.getDate()}
                          </span>
                        )}
                      </div>
                      <span className="mt-0.5 text-[10px] font-medium tabular-nums text-content-muted">
                        {periodFilter === 'ANO' ? d.getFullYear() : formatDateBR(d)}
                      </span>
                      {holiday && (
                        <div className="mt-0.5 max-w-full px-1">
                          <span
                            className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-amber-200/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-800"
                            title={holiday.name}
                          >
                            <i className="ph-fill ph-flag-banner text-[9px] text-amber-600" aria-hidden="true" />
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
            className="grid min-h-0 flex-1 overflow-hidden"
            style={{
              gridTemplateRows: `repeat(${CLINIC_HOURS.length}, minmax(0, 1fr))`,
            }}
          >
            {CLINIC_HOURS.map((hour) => {
              const hourNum = parseInt(hour.split(':')[0], 10);
              return (
                <div
                  key={hour}
                  className="grid min-h-0 border-b border-line-subtle last:border-b-0"
                  style={{ gridTemplateColumns: gridCols }}
                >
                  <div className="flex select-none items-center justify-end border-r border-line bg-surface-muted/60 px-2 py-0.5 text-right text-[11px] font-semibold tabular-nums text-content-muted">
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
                        className={`group relative flex min-h-0 cursor-pointer flex-col justify-center overflow-hidden border-r border-line-subtle p-0.5 transition-all last:border-r-0 sm:p-1 ${
                          isDragOver && !isOriginSlot
                            ? 'bg-brand-subtle ring-2 ring-inset ring-brand-primary/80'
                            : holiday
                              ? 'bg-amber-50/30 hover:bg-amber-100/50'
                              : 'hover:bg-brand-subtle/40'
                        }`}
                        title={
                          holiday
                            ? `Feriado Nacional: ${holiday.name} - Clique para agendar`
                            : `Clique para agendar em ${formatDateBR(d)} às ${hour}`
                        }
                      >
                        {isDragOver && !isOriginSlot && (
                          <div className="pointer-events-none truncate rounded-lg border border-dashed border-brand-primary bg-brand-subtle px-1.5 py-0.5 text-center text-[10px] font-bold text-brand-text">
                            Soltar ({hour})
                          </div>
                        )}

                        {isDayView && cellAppts.length === 0 && !isDragOver && (
                          <div className="pointer-events-none flex h-full items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                            <span className="flex items-center gap-1 text-[11px] font-semibold text-brand-text">
                              <i className="ph-bold ph-plus-circle" aria-hidden="true" />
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
                                  className={`flex min-h-0 min-w-0 flex-1 flex-col justify-center rounded-lg ${
                                    isDayView ? 'px-2.5 py-0.5' : 'px-1.5 py-0.5'
                                  } overflow-hidden border border-l-[3px] text-xs ${
                                    isCancelled
                                      ? 'border-rose-200 border-l-rose-400 bg-rose-50/70 text-rose-800 opacity-75'
                                      : style.bannerBg
                                  } shadow-xs transition-all hover:shadow-card-hover ${
                                    isDraggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                                  } ${isBeingDragged ? 'scale-[0.98] opacity-45' : ''}`}
                                >
                                  {isDayView ? (
                                    <div className="flex min-w-0 items-center justify-between gap-2">
                                      <div className="flex min-w-0 items-center gap-2">
                                        {isDraggable && (
                                          <i
                                            className="ph ph-dots-six-vertical shrink-0 text-xs opacity-60"
                                            aria-hidden="true"
                                          />
                                        )}
                                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80 text-xs">
                                          <i className={`ph-fill ${getPetIcon(a.petSpecies)}`} aria-hidden="true" />
                                        </div>
                                        <span className={`truncate font-display text-xs font-extrabold ${isCancelled ? 'line-through' : ''}`}>
                                          {a.petName}
                                        </span>
                                        <span className="hidden truncate rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold sm:inline">
                                          {a.serviceName}
                                        </span>
                                        <span className="hidden truncate text-[11px] opacity-80 md:inline">
                                          • {a.clientName} ({a.veterinarianName})
                                        </span>
                                      </div>

                                      <div className="flex shrink-0 items-center gap-1.5">
                                        <span
                                          className="rounded-full border px-2 py-0.5 text-[10px] font-bold"
                                          style={{
                                            backgroundColor: statusCfg.bg,
                                            color: statusCfg.text,
                                            borderColor: statusCfg.border,
                                          }}
                                        >
                                          {statusCfg.label}
                                        </span>
                                        <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
                                          {formatTimeBR(a.startTime)}–{formatTimeBR(a.endTime)}
                                        </span>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="min-w-0 leading-tight">
                                      <div className="flex min-w-0 items-center justify-between gap-1 font-bold">
                                        <span className="flex min-w-0 items-center gap-1">
                                          <i className={`ph-fill ${getPetIcon(a.petSpecies)} shrink-0 text-[10px]`} aria-hidden="true" />
                                          <span className={`truncate text-[11px] ${isCancelled ? 'line-through' : ''}`}>
                                            {a.petName}
                                          </span>
                                        </span>
                                        <span className="shrink-0 text-[9.5px] font-bold tabular-nums opacity-85">
                                          {formatTimeBR(a.startTime)}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between gap-1 truncate text-[9.5px] font-medium opacity-85">
                                        <span className="truncate">{a.serviceName}</span>
                                        {isCancelled && (
                                          <span className="shrink-0 text-[8.5px] font-bold uppercase text-rose-600">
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
