'use client';

import React from 'react';
import {
  AppointmentDetailedView,
  AppointmentStatus,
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
  if (!appointment) return null;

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
        </div>

        {/* Guia Didático de Fluxo de Estados */}
        <div className="mb-4 text-[11px] text-slate-400">
          <strong>Fluxo Recomendado:</strong> Agendado &rarr; Confirmado &rarr; Em Atendimento &rarr; Concluído.
        </div>

        {/* Ações de Transição de Estado */}
        <div className="flex flex-wrap gap-2 justify-end items-center">
          {appointment.status === 'CONCLUIDO' && (
            <span className="mr-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
              <i className="ph-fill ph-lock text-slate-400"></i>
              Consulta finalizada — edição bloqueada
            </span>
          )}

          {onEdit && appointment.status !== 'CONCLUIDO' && appointment.status !== 'CANCELADO' && (
            <button
              type="button"
              onClick={() => onEdit(appointment)}
              className="mr-auto border border-slate-200 text-slate-700 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50 font-semibold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <i className="ph ph-pencil-simple text-sm"></i>
              Editar Consulta
            </button>
          )}
          {appointment.status === 'AGENDADO' && (
            <button
              onClick={() => onUpdateStatus(appointment.id, 'CONFIRMADO')}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-sm shadow-emerald-600/20"
            >
              <span className="flex items-center gap-1.5">
                <i className="ph ph-check text-xs"></i>
                Confirmar Presença
              </span>
            </button>
          )}

          {appointment.status === 'CONFIRMADO' && (
            <>
              <button
                onClick={() => onUpdateStatus(appointment.id, 'EM_ATENDIMENTO')}
                className="bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs px-4 py-2 rounded-lg cursor-pointer transition-colors shadow-sm shadow-amber-500/20"
              >
                <span className="flex items-center gap-1.5">
                  <i className="ph ph-play text-xs"></i>
                  Iniciar Atendimento
                </span>
              </button>
              <button
                onClick={() => onUpdateStatus(appointment.id, 'NAO_COMPARECEU')}
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs px-3 py-2 rounded-lg cursor-pointer transition-colors"
              >
                Não Compareceu
              </button>
            </>
          )}

          {appointment.status === 'EM_ATENDIMENTO' && (
            <button
              onClick={() => onUpdateStatus(appointment.id, 'CONCLUIDO')}
              className="bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs px-5 py-2 rounded-lg cursor-pointer transition-colors shadow-sm"
            >
              <span className="flex items-center gap-1.5">
                <i className="ph ph-check-circle text-xs"></i>
                Finalizar Atendimento
              </span>
            </button>
          )}

          {appointment.status !== 'CANCELADO' && appointment.status !== 'CONCLUIDO' && (
            <button
              onClick={() => onCancel(appointment.id)}
              className="border border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <i className="ph ph-x-circle text-sm"></i>
              Cancelar Consulta
            </button>
          )}

          {onDelete && (
            <button
              onClick={() => onDelete(appointment.id)}
              className="border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-600 hover:text-white font-semibold text-xs px-3.5 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1.5"
              title="Excluir permanentemente do sistema e do banco de dados"
            >
              <i className="ph ph-trash text-sm"></i>
              Excluir
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
