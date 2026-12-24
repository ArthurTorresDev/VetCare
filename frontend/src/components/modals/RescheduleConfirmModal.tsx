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
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm modal-backdrop-enter"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 modal-panel-enter"
      >
        {/* Cabeçalho */}
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-subtle text-brand-text">
              <i className="ph-fill ph-calendar-check text-2xl" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="reschedule-dialog-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                Confirmar Remarcação
              </h3>
              <p className="text-xs text-content-secondary">
                Revise o novo dia e horário antes de salvar.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary disabled:opacity-50"
            aria-label="Fechar confirmação"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        {/* Resumo do Agendamento */}
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-surface-muted p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-xl text-brand-text">
            <i className={`ph-fill ${petIcon}`} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-sm font-extrabold text-content-strong">
                {appointment.petName}
              </span>
              <span className="shrink-0 rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-[10px] font-bold text-brand-text">
                {appointment.serviceName}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-content-secondary">
              Tutor:{' '}
              <span className="font-semibold text-content-primary">{appointment.clientName}</span>
            </p>
          </div>
        </div>

        {/* Comparação De -> Para */}
        <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
          <div className="rounded-2xl border border-line bg-surface-muted p-3 text-center">
            <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-content-muted">
              Horário Atual
            </span>
            <span className="block text-xs font-bold tabular-nums text-content-primary">
              {formatDateBR(appointment.startTime)}
            </span>
            <span className="mt-0.5 block font-display text-sm font-extrabold tabular-nums text-content-secondary">
              {formatTimeBR(appointment.startTime)}
            </span>
          </div>

          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-border bg-brand-subtle text-brand-text">
            <i className="ph-bold ph-arrow-right text-sm" aria-hidden="true" />
          </div>

          <div className="space-y-1.5 rounded-2xl border-2 border-brand-primary/60 bg-brand-subtle/60 p-2.5 text-center">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-text">
              Novo Horário
            </span>
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEditedDate(e.target.value)}
              aria-label="Nova data da remarcação"
              className="w-full rounded-xl border border-brand-border bg-surface px-2 py-1 text-center text-xs font-bold tabular-nums text-content-strong focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            />
            <input
              type="time"
              value={effectiveTime}
              onChange={(e) => setEditedTime(e.target.value)}
              aria-label="Novo horário da remarcação"
              className="w-full rounded-xl border border-brand-border bg-surface px-2 py-1 text-center font-display text-sm font-extrabold tabular-nums text-brand-text focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
            />
          </div>
        </div>

        {/* Alertas informativos (Feriado / Conflito) */}
        {checking && (
          <div className="mb-3 flex items-center gap-2 text-xs text-content-muted">
            <i className="ph ph-spinner animate-spin text-brand-primary" aria-hidden="true" />
            <span>Verificando disponibilidade e conflitos...</span>
          </div>
        )}

        {!checking && dateCheck?.hasWarning && (
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <i className="ph-fill ph-warning mt-0.5 shrink-0 text-base text-amber-500" aria-hidden="true" />
            <div>
              <span className="block font-bold">Aviso de Disponibilidade</span>
              <span className="text-amber-800">{dateCheck.warnings.join(' ')}</span>
            </div>
          </div>
        )}

        {!checking && conflictingAppt && (
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <i className="ph-fill ph-clock-countdown mt-0.5 shrink-0 text-base text-amber-500" aria-hidden="true" />
            <div>
              <span className="block font-bold">Conflito de Horário (Informativo)</span>
              <span className="text-amber-800">
                Já existe outro agendamento neste intervalo (
                {formatTimeBR(conflictingAppt.startTime)}). Você ainda pode confirmar a remarcação.
              </span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-3 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
          >
            <i className="ph-fill ph-warning-circle mt-0.5 shrink-0 text-base text-rose-500" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Ações */}
        <div className="flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmClick}
            className="vc-tactile inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting ? (
              <>
                <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                Remarcando...
              </>
            ) : (
              <>
                <i className="ph-bold ph-check text-sm" aria-hidden="true" />
                Confirmar Remarcação
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
