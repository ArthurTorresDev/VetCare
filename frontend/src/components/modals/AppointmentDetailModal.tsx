'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppointmentDetailedView,
  AppointmentStatus,
  TRIAGE_QUESTION_LABELS,
  formatDateBR,
  formatTimeBR,
  formatCurrencyBRL,
  getPetIcon,
} from '@vetcare/shared';
import { useModalPresence } from '../../hooks/useModalPresence';
import {
  buildWhatsAppAppointmentUrl,
  getRecommendedWhatsAppKind,
} from '../../utils/whatsapp';

interface AppointmentDetailModalProps {
  appointment: AppointmentDetailedView | null;
  onClose: () => void;
  onEdit?: (appointment: AppointmentDetailedView) => void;
  onUpdateStatus: (id: string, newStatus: AppointmentStatus) => Promise<any>;
  onCancel: (id: string) => void;
  onDelete?: (id: string) => void;
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  appointment,
  onClose,
  onEdit,
  onUpdateStatus,
  onCancel,
  onDelete,
}) => {
  const [copyFeedback, setCopyFeedback] = useState('');
  const [loadingStatus, setLoadingStatus] = useState<AppointmentStatus | null>(null);
  const autoStartedEmergencyRef = useRef<string | null>(null);
  const lastAppointmentRef = useRef<AppointmentDetailedView | null>(appointment);
  if (appointment) lastAppointmentRef.current = appointment;
  const activeAppointment = appointment ?? lastAppointmentRef.current;
  const { shouldRender, backdropAnimationClass, panelAnimationClass } = useModalPresence(Boolean(appointment));

  useEffect(() => {
    if (!appointment) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appointment, onClose]);

  const isUpdating = loadingStatus !== null;
  const isEmergencyAppointment = activeAppointment?.serviceCategory === 'EMERGENCIA';
  const initialNextStatus: AppointmentStatus = isEmergencyAppointment ? 'EM_ATENDIMENTO' : 'CONFIRMADO';

  const handleStatusTransition = useCallback(
    async (nextStatus: AppointmentStatus) => {
      if (!activeAppointment || isUpdating) return;
      setLoadingStatus(nextStatus);
      try {
        await onUpdateStatus(activeAppointment.id, nextStatus);
      } finally {
        setLoadingStatus(null);
      }
    },
    [activeAppointment, isUpdating, onUpdateStatus],
  );

  useEffect(() => {
    if (
      !appointment ||
      appointment.serviceCategory !== 'EMERGENCIA' ||
      appointment.status !== 'AGENDADO' ||
      autoStartedEmergencyRef.current === appointment.id
    ) return;

    autoStartedEmergencyRef.current = appointment.id;
    void handleStatusTransition('EM_ATENDIMENTO');
  }, [appointment, handleStatusTransition]);

  if (!shouldRender || !activeAppointment) return null;

  const triageEntries = Object.entries(activeAppointment.triageAnswers || {});

  const copyClinicalSummary = async () => {
    const triage = triageEntries
      .map(([question, answer]) => `- ${TRIAGE_QUESTION_LABELS[question] || question}: ${answer ? 'Sim' : 'Não'}`)
      .join('\n');
    const summary = [
      'RESUMO DO ATENDIMENTO — VETCARE',
      `Agendamento: ${activeAppointment.id}`,
      `Tutor: ${activeAppointment.clientName} | ${activeAppointment.clientPhone} | ${activeAppointment.clientEmail}`,
      `Paciente: ${activeAppointment.petName} (${activeAppointment.petSpecies} / ${activeAppointment.petBreed})`,
      `Serviço: ${activeAppointment.serviceName}`,
      `Profissional: ${activeAppointment.veterinarianName}`,
      `Início: ${formatDateBR(activeAppointment.startTime)} às ${formatTimeBR(activeAppointment.startTime)}`,
      `Fim: ${formatDateBR(activeAppointment.endTime)} às ${formatTimeBR(activeAppointment.endTime)}`,
      `Situação: ${activeAppointment.status}`,
      `Valor previsto: ${formatCurrencyBRL(activeAppointment.servicePrice)}`,
      activeAppointment.notes ? `Observações clínicas:\n${activeAppointment.notes}` : '',
      triage ? `Triagem:\n${triage}` : '',
    ].filter(Boolean).join('\n');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        throw new Error('Clipboard API indisponível');
      }
      setCopyFeedback('Resumo copiado para a área de transferência');
      window.setTimeout(() => setCopyFeedback(''), 2500);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = summary;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.pointerEvents = 'none';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!copied) throw new Error('execCommand falhou');
        setCopyFeedback('Resumo copiado para a área de transferência');
        window.setTimeout(() => setCopyFeedback(''), 2500);
      } catch {
        setCopyFeedback('Não foi possível acessar a área de transferência');
      }
    }
  };

  const petIcon = getPetIcon(activeAppointment.petSpecies);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-detail-title"
      className={`fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm ${backdropAnimationClass}`}
    >
      <div
        className={`my-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 ${panelAnimationClass}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-border/60 bg-brand-subtle text-2xl text-brand-text">
              <i className={`ph-fill ${petIcon}`} aria-hidden="true" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-[11px] font-bold text-brand-text">
                {activeAppointment.serviceCategory} &bull; {activeAppointment.status}
              </span>
              <h3
                id="appointment-detail-title"
                className="mt-1 font-display text-xl font-extrabold tracking-tight text-content-strong"
              >
                {activeAppointment.petName}
              </h3>
              <p className="text-xs text-content-secondary">
                {activeAppointment.petSpecies} &bull; {activeAppointment.petBreed}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary"
            aria-label="Fechar modal"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        {/* Detalhes Clínicos */}
        <div className="my-2 space-y-2.5 border-y border-line py-4 text-xs sm:text-sm">
          {[
            ['Tutor Responsável', `${activeAppointment.clientName}`, false],
            ['Telefone / WhatsApp', `${activeAppointment.clientPhone}`, true],
            ['E-mail do Tutor', activeAppointment.clientEmail, false],
            ['Procedimento', activeAppointment.serviceName, false],
            [
              'Data & Horário',
              `${formatDateBR(activeAppointment.startTime)} às ${formatTimeBR(
                activeAppointment.startTime,
              )}`,
              true,
            ],
            ['Veterinário(a)', activeAppointment.veterinarianName, false],
            ...(activeAppointment.resourceName
              ? [
                  [
                    'Consultório / Sala',
                    `${activeAppointment.resourceName}${activeAppointment.resourceOfficeName ? ` (${activeAppointment.resourceOfficeName})` : ''}`,
                    false,
                  ] as const,
                ]
              : []),
            ['Valor Previsto', formatCurrencyBRL(activeAppointment.servicePrice), true],
            [
              'Criado por',
              (activeAppointment.createdByUser || 'Recepção (VetCare)').replace(/MedPet/gi, 'VetCare'),
              false,
            ],
          ].map(([label, value, isTabular]) => (
            <div key={String(label)} className="flex items-center justify-between gap-4 py-0.5">
              <span className="text-content-secondary">{label}:</span>
              <span
                className={`text-right font-semibold text-content-strong ${isTabular ? 'tabular-nums' : ''}`}
              >
                {value}
              </span>
            </div>
          ))}

          {activeAppointment.notes && (
            <div className="border-t border-line-subtle pt-3">
              <span className="mb-1.5 block text-xs font-semibold text-content-secondary">
                Observações Clínicas:
              </span>
              <p className="rounded-2xl border border-line bg-surface-muted p-3 text-xs leading-relaxed text-content-primary">
                {activeAppointment.notes}
              </p>
            </div>
          )}

          {triageEntries.length > 0 && (
            <div className="border-t border-line-subtle pt-3">
              <span className="mb-1.5 block text-xs font-semibold text-content-secondary">
                Triagem Clínica:
              </span>
              <ul className="space-y-1.5 rounded-2xl border border-line bg-surface-muted p-3 text-xs text-content-primary">
                {triageEntries.map(([key, answer]) => (
                  <li key={key} className="flex items-center justify-between gap-2">
                    <span>{TRIAGE_QUESTION_LABELS[key] || key}</span>
                    <span className={`font-bold ${answer ? 'text-amber-700' : 'text-brand-text'}`}>
                      {answer ? 'Sim' : 'Não'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Guia Didático de Fluxo de Estados */}
        <div className="mb-4 text-[11px] text-content-muted">
          <strong className="text-content-secondary">Fluxo Recomendado:</strong>{' '}
          {isEmergencyAppointment
            ? 'Em Atendimento → Concluído.'
            : 'Agendado → Confirmado → Em Atendimento → Concluído.'}
        </div>

        {/* Ações de Transição de Estado */}
        <div className="space-y-2.5 border-t border-line pt-3">
          {activeAppointment.status === 'AGENDADO' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition(initialNextStatus)}
                className="vc-tactile flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition-all hover:bg-brand-hover disabled:opacity-75"
              >
                {loadingStatus === initialNextStatus ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                    {isEmergencyAppointment ? 'Iniciando atendimento...' : 'Confirmando presença...'}
                  </>
                ) : (
                  <>
                    <i className={`ph-bold ${isEmergencyAppointment ? 'ph-play' : 'ph-check'} text-sm`} aria-hidden="true" />
                    {isEmergencyAppointment ? 'Iniciar Atendimento' : 'Confirmar Presença'}
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition('NAO_COMPARECEU')}
                className="vc-tactile flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-purple-700 disabled:opacity-75"
              >
                {loadingStatus === 'NAO_COMPARECEU' ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                    Registrando...
                  </>
                ) : (
                  <>
                    <i className="ph ph-user-minus text-sm" aria-hidden="true" />
                    Não Compareceu
                  </>
                )}
              </button>
            </div>
          )}

          {activeAppointment.status === 'CONFIRMADO' && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition('EM_ATENDIMENTO')}
                className="vc-tactile flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-amber-600 disabled:opacity-75"
              >
                {loadingStatus === 'EM_ATENDIMENTO' ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                    Iniciando...
                  </>
                ) : (
                  <>
                    <i className="ph-fill ph-play text-sm" aria-hidden="true" />
                    Iniciar Atendimento
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition('NAO_COMPARECEU')}
                className="vc-tactile flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-purple-700 disabled:opacity-75"
              >
                {loadingStatus === 'NAO_COMPARECEU' ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                    Registrando...
                  </>
                ) : (
                  <>
                    <i className="ph ph-user-minus text-sm" aria-hidden="true" />
                    Não Compareceu
                  </>
                )}
              </button>
            </div>
          )}

          {activeAppointment.status === 'EM_ATENDIMENTO' && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void handleStatusTransition('CONCLUIDO')}
              className="vc-tactile flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-surface-inverse px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:opacity-90 disabled:opacity-75"
            >
              {loadingStatus === 'CONCLUIDO' ? (
                <>
                  <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />
                  Finalizando...
                </>
              ) : (
                <>
                  <i className="ph-fill ph-check-circle text-sm" aria-hidden="true" />
                  Finalizar Atendimento
                </>
              )}
            </button>
          )}

          {activeAppointment.status === 'CONCLUIDO' && (
            <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface-raised px-3 py-2.5 text-xs font-semibold text-content-secondary">
              <i className="ph-fill ph-lock text-content-muted" aria-hidden="true" />
              Consulta finalizada — edição bloqueada
            </div>
          )}

          {(() => {
            const { kind, label } = getRecommendedWhatsAppKind(activeAppointment.status);
            const whatsappUrl = buildWhatsAppAppointmentUrl(activeAppointment, kind);
            if (!whatsappUrl) return null;
            return (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-brand-border bg-[#25D366]/10 px-3.5 py-2.5 text-xs font-bold text-brand-text transition-colors hover:bg-[#25D366]/20"
              >
                <i className="ph-fill ph-whatsapp-logo text-base text-[#16A34A]" aria-hidden="true" />
                {label}
              </a>
            );
          })()}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void copyClinicalSummary()}
              className="inline-flex min-w-[120px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-brand-border bg-brand-subtle px-3 py-2.5 text-xs font-bold text-brand-text transition-colors hover:bg-brand-100 disabled:opacity-50"
            >
              <i className="ph ph-copy text-sm" aria-hidden="true" />
              Copiar resumo
            </button>

            {onEdit && activeAppointment.status !== 'CONCLUIDO' && activeAppointment.status !== 'CANCELADO' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onEdit(activeAppointment)}
                className="inline-flex min-w-[100px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs font-bold text-content-primary transition-colors hover:border-brand-border hover:bg-brand-subtle hover:text-brand-text disabled:opacity-50"
              >
                <i className="ph ph-pencil-simple text-sm" aria-hidden="true" />
                Editar
              </button>
            )}

            {activeAppointment.status !== 'CANCELADO' && activeAppointment.status !== 'CONCLUIDO' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onCancel(activeAppointment.id)}
                className="inline-flex min-w-[100px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-100 disabled:opacity-50"
              >
                <i className="ph ph-x-circle text-sm" aria-hidden="true" />
                Cancelar
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onDelete(activeAppointment.id)}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white disabled:opacity-50"
                title="Excluir permanentemente do sistema e do banco de dados"
              >
                <i className="ph ph-trash text-sm" aria-hidden="true" />
                Excluir
              </button>
            )}
          </div>
        </div>
        {copyFeedback && (
          <p role="status" aria-live="polite" className="mt-2.5 text-right text-xs font-semibold text-brand-text">
            {copyFeedback}
          </p>
        )}
      </div>
    </div>
  );
};
