'use client';

import React from 'react';
import { ClinicService, formatCurrencyBRL } from '@vetcare/shared';

interface ServicesTabProps {
  services: ClinicService[];
  onOpenNewServiceModal: () => void;
  onEditService?: (service: ClinicService) => void;
  onToggleActive: (id: string, currentStatus: boolean) => void;
  onDeleteService?: (id: string, name: string) => void;
  canCreateServices?: boolean;
  onGoToPlans?: () => void;
}

export const ServicesTab: React.FC<ServicesTabProps> = ({
  services,
  onOpenNewServiceModal,
  onEditService,
  onToggleActive,
  onDeleteService,
  canCreateServices = true,
  onGoToPlans,
}) => {
  return (
    <div>
      <div className="bg-white rounded-xl border border-slate-200/80 p-3 mb-3 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
            <i className="ph ph-stethoscope text-emerald-600 text-lg"></i>
            Catálogo de Serviços da Clínica
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Administre procedimentos, durações padrão, valores, orientações e recursos necessários para o atendimento.
          </p>
        </div>

        {canCreateServices ? (
          <button
            onClick={onOpenNewServiceModal}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-emerald-500/20 shrink-0"
          >
            <i className="ph ph-plus-circle text-base"></i> Novo Serviço Clínico
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoToPlans}
            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="No plano Free você pode editar os serviços padrão; criação liberada no Básico+."
          >
            <i className="ph ph-sparkle text-sm"></i>
            Criar serviços: Plano Básico+
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
        {services.map((s) => (
          <div
            key={s.id}
            className={`bg-white rounded-xl border p-3 shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${s.isActive ? 'border-slate-200/90' : 'border-slate-200 opacity-60 bg-slate-50/60'
              }`}
          >
            <div>
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.colorHex || '#0284c7' }}
                  ></span>
                  {s.category}
                </span>

                <button
                  onClick={() => onToggleActive(s.id, s.isActive)}
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border transition-colors cursor-pointer ${s.isActive
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200'
                    }`}
                  title="Clique para alternar situação ativo/inativo"
                >
                  <span className="flex items-center gap-1">
                    <i className={`ph ${s.isActive ? 'ph-check' : 'ph-x'} text-xs`}></i>
                    {s.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </button>
              </div>

              <h3 className="font-bold text-slate-800 text-sm mb-0.5">{s.name}</h3>
              {s.description && (
                <p className="text-[11px] text-slate-500 mb-2 leading-snug line-clamp-2">{s.description}</p>
              )}

              <div className="space-y-1 text-[11px] text-slate-600 border-t border-slate-100 pt-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">Duração Padrão:</span>
                  <span className="font-semibold text-slate-700">
                    {s.durationMinutes > 0 ? `${s.durationMinutes} minutos` : 'Sem duração fixa'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Valor Estimado:</span>
                  <span className="font-bold text-slate-800">{formatCurrencyBRL(s.price)}</span>
                </div>
                {s.requiredProfessional && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Profissional Necessário:</span>
                    <span className="font-medium text-slate-700 truncate max-w-[170px]">
                      {s.requiredProfessional}
                    </span>
                  </div>
                )}
                {s.requiredResource && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Recurso / Sala:</span>
                      <span className="font-medium text-slate-700">{s.requiredResource}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Buffer de Higienização:</span>
                      <span className="font-medium text-slate-700">{s.resourceBufferMinutes ?? 15} min</span>
                    </div>
                  </>
                )}
              </div>

              {s.instructions && (
                <div className="mt-2 p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-500 leading-snug">
                  <strong className="text-slate-700 block mb-0.5">Orientações de preparo:</strong>
                  <span className="line-clamp-2">{s.instructions}</span>
                </div>
              )}
            </div>

            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">ID: {s.id}</span>
              <div className="flex items-center gap-2">
                {onEditService && (
                  <button
                    onClick={() => onEditService(s)}
                    className="text-xs text-slate-600 hover:text-emerald-600 font-semibold px-2 py-1 rounded hover:bg-emerald-50 transition-colors cursor-pointer inline-flex items-center gap-1"
                    title="Editar serviço"
                  >
                    <i className="ph ph-pencil-simple text-xs"></i>
                    Editar
                  </button>
                )}
                {onDeleteService && canCreateServices && (
                  <button
                    onClick={() => onDeleteService(s.id, s.name)}
                    className="text-xs text-rose-500 hover:text-rose-700 font-semibold px-2 py-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    Excluir
                  </button>
                )}
                <button
                  onClick={() => onToggleActive(s.id, s.isActive)}
                  className="text-xs font-semibold text-slate-600 hover:text-emerald-600 transition-colors cursor-pointer"
                >
                  {s.isActive ? 'Pausar serviço' : 'Reativar serviço'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
