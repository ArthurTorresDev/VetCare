'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AppointmentDetailedView,
  DateCheckResult,
  formatDateBR,
  formatTimeBR,
  getPetIcon,
  localDateTimeToISOString,
} from '@vetcare/shared';
import * as appointmentService from '../../services/appointment.service';
import { checkDateAvailability } from '../../services/holiday.service';

export interface PendingReschedule {
  appointment: AppointmentDetailedView;
  targetDateIso: string;
  targetHour: string;
}

interface RescheduleConfirmModalProps {
  pending: PendingReschedule | null;
  onConfirm: (
    appointmentId: string,
    newStartTimeIso: string,
    durationMinutes: number,
  ) => Promise<void>;
  onCancel: () => void;
}

export const RescheduleConfirmModal: React.FC<RescheduleConfirmModalProps> = ({
  pending,
  onConfirm,
  onCancel,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dateCheck, setDateCheck] = useState<DateCheckResult | null>(null);
  const [conflictingAppt, setConflictingAppt] = useState<any | null>(null);
  const [editedDate, setEditedDate] = useState('');
  const [editedTime, setEditedTime] = useState('');

  useEffect(() => {
    if (!pending) {
      setEditedDate('');
      setEditedTime('');
      return;
    }
    setEditedDate(pending.targetDateIso);
    setEditedTime(pending.targetHour);
  }, [pending]);

  const effectiveDate = editedDate || pending?.targetDateIso || '';
  const effectiveTime = editedTime || pending?.targetHour || '';

  const durationMinutes = useMemo(() => {
    if (!pending) return 30;
    const startMs = new Date(pending.appointment.startTime).getTime();
    const endMs = new Date(pending.appointment.endTime).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs <= startMs) return 30;
    return Math.max(15, Math.round((endMs - startMs) / 60_000));
  }, [pending]);

  const newStartIso = useMemo(() => {
    if (!pending || !effectiveDate || !effectiveTime) return '';
    return localDateTimeToISOString(effectiveDate, effectiveTime);
  }, [pending, effectiveDate, effectiveTime]);

  useEffect(() => {
    if (!pending || !newStartIso) {
      setErrorMessage(null);
      setDateCheck(null);
      setConflictingAppt(null);
      return;
    }

    let isMounted = true;
    setErrorMessage(null);
    setChecking(true);

    (async () => {
      try {
        const [availability, conflict] = await Promise.all([
          checkDateAvailability(effectiveDate, effectiveTime),
          appointmentService.checkScheduleConflict(
            newStartIso,
            durationMinutes,
            pending.appointment.id,
          ),
        ]);
        if (!isMounted) return;
        setDateCheck(availability);
        setConflictingAppt(conflict.hasConflict ? conflict.conflictingWith : null);
      } catch (err) {
        console.error('[RescheduleCheck Error]', err);
      } finally {
        if (isMounted) setChecking(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [pending, effectiveDate, effectiveTime, newStartIso, durationMinutes]);

  useEffect(() => {
    if (!pending) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pending, submitting, onCancel]);

  if (!pending) return null;

  const { appointment } = pending;
  const petIcon = getPetIcon(appointment.petSpecies);

  const handleConfirmClick = async () => {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await onConfirm(appointment.id, newStartIso, durationMinutes);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao remarcar agendamento. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-dialog-title"
      onClick={() => {
        if (!submitting) onCancel();
      }}
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100"
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <i className="ph-fill ph-calendar-check text-2xl"></i>
            </div>
            <div>
              <h3 id="reschedule-dialog-title" className="text-base font-bold text-slate-800">
                Confirmar Remarcação
              </h3>
              <p className="text-xs text-slate-500">
                Revise o novo dia e horário antes de salvar.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50"
            aria-label="Fechar confirmação"
          >
            <i className="ph ph-x text-base"></i>
          </button>
        </div>

        {/* Resumo do Agendamento */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 mb-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white text-emerald-600 border border-slate-200 flex items-center justify-center text-xl shrink-0">
            <i className={`ph-fill ${petIcon}`}></i>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-slate-800 truncate">
                {appointment.petName}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                {appointment.serviceName}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Tutor: <span className="font-medium text-slate-700">{appointment.clientName}</span>
            </p>
          </div>
        </div>

        {/* Comparação De -> Para */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Horário Atual
            </span>
            <span className="block text-xs font-bold text-slate-700">
              {formatDateBR(appointment.startTime)}
            </span>
            <span className="block text-sm font-extrabold text-slate-600 mt-0.5">
              {formatTimeBR(appointment.startTime)}
            </span>
          </div>

          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200">
            <i className="ph-bold ph-arrow-right text-sm"></i>
          </div>

          <div className="rounded-xl border-2 border-emerald-500/60 bg-emerald-50/50 p-2.5 text-center space-y-1.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Novo Horário
            </span>
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEditedDate(e.target.value)}
              aria-label="Nova data da remarcação"
              className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-xs font-bold text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="time"
              value={effectiveTime}
              onChange={(e) => setEditedTime(e.target.value)}
              aria-label="Novo horário da remarcação"
              className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-sm font-extrabold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Alertas informativos (Feriado / Conflito) */}
        {checking && (
          <div className="text-xs text-slate-400 flex items-center gap-2 mb-3">
            <i className="ph ph-spinner animate-spin text-emerald-500"></i>
            <span>Verificando disponibilidade e conflitos...</span>
          </div>
        )}

        {!checking && dateCheck?.hasWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 flex items-start gap-2.5 text-xs text-amber-900">
            <i className="ph-fill ph-warning text-amber-500 text-base shrink-0 mt-0.5"></i>
            <div>
              <span className="font-bold block">Aviso de Disponibilidade</span>
              <span className="text-amber-800">{dateCheck.warnings.join(' ')}</span>
            </div>
          </div>
        )}

        {!checking && conflictingAppt && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 flex items-start gap-2.5 text-xs text-amber-900">
            <i className="ph-fill ph-clock-countdown text-amber-500 text-base shrink-0 mt-0.5"></i>
            <div>
              <span className="font-bold block">Conflito de Horário (Informativo)</span>
              <span className="text-amber-800">
                Já existe outro agendamento neste intervalo (
                {formatTimeBR(conflictingAppt.startTime)}). Você ainda pode confirmar a remarcação.
              </span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-3 flex items-start gap-2 text-xs text-rose-700">
            <i className="ph-fill ph-warning-circle text-rose-500 text-base shrink-0 mt-0.5"></i>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Ações */}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmClick}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm shadow-emerald-600/20 cursor-pointer transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <i className="ph ph-spinner animate-spin text-sm"></i>
                Remarcando...
              </>
            ) : (
              <>
                <i className="ph-bold ph-check text-sm"></i>
                Confirmar Remarcação
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
