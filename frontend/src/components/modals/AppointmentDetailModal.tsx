'use client';

import React, { useEffect, useState } from 'react';
import {
  AppointmentDetailedView,
  AppointmentStatus,
  TRIAGE_QUESTION_LABELS,
  formatDateBR,
  formatTimeBR,
  formatCurrencyBRL,
  getPetIcon,
} from '@vetcare/shared';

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

  useEffect(() => {
    if (!appointment) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appointment, onClose]);

  if (!appointment) return null;

  const triageEntries = Object.entries(appointment.triageAnswers || {});
  const isUpdating = loadingStatus !== null;

  const handleStatusTransition = async (nextStatus: AppointmentStatus) => {
    if (isUpdating) return;
    setLoadingStatus(nextStatus);
    try {
      await onUpdateStatus(appointment.id, nextStatus);
    } finally {
      setLoadingStatus(null);
    }
  };

  const copyClinicalSummary = async () => {
    const triage = triageEntries
      .map(([question, answer]) => `- ${TRIAGE_QUESTION_LABELS[question] || question}: ${answer ? 'Sim' : 'Não'}`)
      .join('\n');
    const summary = [
      'RESUMO DO ATENDIMENTO — VETCARE',
      `Agendamento: ${appointment.id}`,
      `Tutor: ${appointment.clientName} | ${appointment.clientPhone} | ${appointment.clientEmail}`,
      `Paciente: ${appointment.petName} (${appointment.petSpecies} / ${appointment.petBreed})`,
      `Serviço: ${appointment.serviceName}`,
      `Profissional: ${appointment.veterinarianName}`,
      `Início: ${formatDateBR(appointment.startTime)} às ${formatTimeBR(appointment.startTime)}`,
      `Fim: ${formatDateBR(appointment.endTime)} às ${formatTimeBR(appointment.endTime)}`,
      `Situação: ${appointment.status}`,
      `Valor previsto: ${formatCurrencyBRL(appointment.servicePrice)}`,
      appointment.notes ? `Observações clínicas:\n${appointment.notes}` : '',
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

  const petIcon = getPetIcon(appointment.petSpecies);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="appointment-detail-title"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-100 max-h-[90dvh] overflow-y-auto">
        <div className="flex justify-between items-start mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl shrink-0 border border-emerald-100">
              <i className={`ph-fill ${petIcon}`}></i>
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                {appointment.serviceCategory} &bull; {appointment.status}
              </span>
              <h3 id="appointment-detail-title" className="text-xl font-bold text-slate-800 mt-1">
                {appointment.petName}
              </h3>
              <p className="text-xs text-slate-500">
                {appointment.petSpecies} &bull; {appointment.petBreed}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Fechar modal"
          >
            <i className="ph ph-x text-base"></i>
          </button>
        </div>

        {/* Detalhes Clínicos */}
        <div className="space-y-2.5 text-xs sm:text-sm border-t border-b border-slate-100 py-4 my-2">
          {[
            ['Tutor Responsável', `${appointment.clientName}`],
            ['Telefone / WhatsApp', `${appointment.clientPhone}`],
            ['E-mail do Tutor', appointment.clientEmail],
            ['Procedimento', appointment.serviceName],
            [
              'Data & Horário',
              `${formatDateBR(appointment.startTime)} às ${formatTimeBR(
                appointment.startTime,
              )}`,
            ],
            ['Veterinário(a)', appointment.veterinarianName],
            ['Valor Previsto', formatCurrencyBRL(appointment.servicePrice)],
            [
              'Criado por',
              (appointment.createdByUser || 'Recepção (VetCare)').replace(/MedPet/gi, 'VetCare'),
            ],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between items-center py-0.5">
              <span className="text-slate-500">{label}:</span>
              <span className="font-semibold text-slate-800 text-right">{value}</span>
            </div>
          ))}

          {appointment.notes && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-slate-500 block text-xs font-semibold mb-1">
                Observações Clínicas:
              </span>
              <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200 leading-relaxed">
                {appointment.notes}
              </p>
            </div>
          )}

          {triageEntries.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <span className="text-slate-500 block text-xs font-semibold mb-1.5">
                Triagem Clínica:
              </span>
              <ul className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-700">
                {triageEntries.map(([key, answer]) => (
                  <li key={key} className="flex items-center justify-between gap-2">
                    <span>{TRIAGE_QUESTION_LABELS[key] || key}</span>
                    <span className={`font-semibold ${answer ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {answer ? 'Sim' : 'Não'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Guia Didático de Fluxo de Estados */}
        <div className="mb-4 text-[11px] text-slate-400">
          <strong>Fluxo Recomendado:</strong> Agendado &rarr; Confirmado &rarr; Em Atendimento &rarr; Concluído.
        </div>

        {/* Ações de Transição de Estado */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          {appointment.status === 'AGENDADO' && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void handleStatusTransition('CONFIRMADO')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-75"
            >
              {loadingStatus === 'CONFIRMADO' ? (
                <>
                  <i className="ph ph-spinner animate-spin text-sm"></i>
                  Confirmando presença...
                </>
              ) : (
                <>
                  <i className="ph-bold ph-check text-sm"></i>
                  Confirmar Presença
                </>
              )}
            </button>
          )}

          {appointment.status === 'CONFIRMADO' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition('EM_ATENDIMENTO')}
                className="bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all shadow-sm shadow-amber-500/20 flex items-center justify-center gap-2 disabled:opacity-75"
              >
                {loadingStatus === 'EM_ATENDIMENTO' ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm"></i>
                    Iniciando...
                  </>
                ) : (
                  <>
                    <i className="ph-fill ph-play text-sm"></i>
                    Iniciar Atendimento
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleStatusTransition('NAO_COMPARECEU')}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 disabled:opacity-75"
              >
                {loadingStatus === 'NAO_COMPARECEU' ? (
                  <>
                    <i className="ph ph-spinner animate-spin text-sm"></i>
                    Registrando...
                  </>
                ) : (
                  <>
                    <i className="ph ph-user-minus text-sm"></i>
                    Não Compareceu
                  </>
                )}
              </button>
            </div>
          )}

          {appointment.status === 'EM_ATENDIMENTO' && (
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void handleStatusTransition('CONCLUIDO')}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs py-2.5 px-5 rounded-xl cursor-pointer transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-75"
            >
              {loadingStatus === 'CONCLUIDO' ? (
                <>
                  <i className="ph ph-spinner animate-spin text-sm"></i>
                  Finalizando...
                </>
              ) : (
                <>
                  <i className="ph-fill ph-check-circle text-sm"></i>
                  Finalizar Atendimento
                </>
              )}
            </button>
          )}

          {appointment.status === 'CONCLUIDO' && (
            <div className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-slate-500 bg-slate-100 py-2 px-3 rounded-xl border border-slate-200">
              <i className="ph-fill ph-lock text-slate-400"></i>
              Consulta finalizada — edição bloqueada
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void copyClinicalSummary()}
              className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer transition-colors disabled:opacity-50"
            >
              <i className="ph ph-copy text-sm"></i>
              Copiar resumo
            </button>

            {onEdit && appointment.status !== 'CONCLUIDO' && appointment.status !== 'CANCELADO' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onEdit(appointment)}
                className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 cursor-pointer transition-colors disabled:opacity-50"
              >
                <i className="ph ph-pencil-simple text-sm"></i>
                Editar
              </button>
            )}

            {appointment.status !== 'CANCELADO' && appointment.status !== 'CONCLUIDO' && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onCancel(appointment.id)}
                className="flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 cursor-pointer transition-colors disabled:opacity-50"
              >
                <i className="ph ph-x-circle text-sm"></i>
                Cancelar
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onDelete(appointment.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors disabled:opacity-50"
                title="Excluir permanentemente do sistema e do banco de dados"
              >
                <i className="ph ph-trash text-sm"></i>
                Excluir
              </button>
            )}
          </div>
        </div>
        {copyFeedback && (
          <p role="status" aria-live="polite" className="mt-2 text-right text-xs font-medium text-emerald-700">
            {copyFeedback}
          </p>
        )}
      </div>
    </div>
  );
};
