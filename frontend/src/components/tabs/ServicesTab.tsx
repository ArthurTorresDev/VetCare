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
  const activeCount = services.filter((s) => s.isActive).length;

  return (
    <div className="space-y-4">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-stethoscope text-xl" aria-hidden="true"></i>
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Catálogo de Serviços Clínicos
            </h2>
            <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
              Administre procedimentos, durações padrão, valores, orientações e recursos necessários.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block font-display text-sm font-bold text-content-strong">
              {services.length} {services.length === 1 ? 'serviço' : 'serviços'}
            </span>
            <span className="text-xs font-medium text-brand-text">
              {activeCount} {activeCount === 1 ? 'ativo' : 'ativos'}
            </span>
          </div>

          {canCreateServices ? (
            <button
              type="button"
              onClick={onOpenNewServiceModal}
              className="vc-tactile flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
            >
              <i className="ph ph-plus-circle text-base" aria-hidden="true"></i>
              Novo Serviço Clínico
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToPlans}
              className="vc-tactile flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100"
              title="No plano Free você pode editar os serviços padrão; criação liberada no Básico+."
            >
              <i className="ph ph-sparkle text-sm" aria-hidden="true"></i>
              Criar serviços: Plano Básico+
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {services.map((s) => (
          <article
            key={s.id}
            className={`vc-tactile flex flex-col justify-between rounded-2xl border p-5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
              s.isActive
                ? 'border-line bg-surface hover:border-brand-border'
                : 'border-line bg-surface-muted opacity-65'
            }`}
          >
            <div>
              <div className="mb-3.5 flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-2.5 py-1 text-xs font-bold text-content-primary">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: s.colorHex || '#15965b' }}
                  ></span>
                  {s.category}
                </span>

                <button
                  type="button"
                  onClick={() => onToggleActive(s.id, s.isActive)}
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-bold transition-colors ${
                    s.isActive
                      ? 'border-brand-border bg-brand-subtle text-brand-text hover:bg-brand-100'
                      : 'border-line bg-surface-raised text-content-secondary hover:bg-surface'
                  }`}
                  title="Clique para alternar situação ativo/inativo"
                >
                  <span className="flex items-center gap-1">
                    <i className={`ph ${s.isActive ? 'ph-check' : 'ph-x'} text-xs`} aria-hidden="true"></i>
                    {s.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </button>
              </div>

              <h3 className="font-display text-base font-bold leading-snug text-content-strong">
                {s.name}
              </h3>
              {s.description && (
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-content-secondary">
                  {s.description}
                </p>
              )}

              <div className="mt-3.5 space-y-1.5 border-t border-line pt-3 text-xs text-content-secondary">
                <div className="flex justify-between gap-2">
                  <span className="text-content-muted">Duração padrão:</span>
                  <span className="font-semibold text-content-primary">
                    {s.durationMinutes > 0 ? `${s.durationMinutes} min` : 'Sem duração fixa'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-content-muted">Valor estimado:</span>
                  <span className="font-display font-extrabold tabular-nums text-content-strong">
                    {formatCurrencyBRL(s.price)}
                  </span>
                </div>
                {s.requiredProfessional && (
                  <div className="flex justify-between gap-2">
                    <span className="text-content-muted">Profissional:</span>
                    <span className="max-w-[170px] truncate font-medium text-content-primary">
                      {s.requiredProfessional}
                    </span>
                  </div>
                )}
              </div>

              {s.instructions && (
                <div className="mt-3 rounded-xl border border-line bg-surface-muted p-2.5 text-[11px] leading-snug text-content-secondary">
                  <strong className="mb-0.5 block text-content-primary">
                    Orientações de preparo:
                  </strong>
                  <span className="line-clamp-2">{s.instructions}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-[11px] font-medium text-content-muted">ID: {s.id}</span>
              <div className="flex items-center gap-1.5">
                {onEditService && (
                  <button
                    type="button"
                    onClick={() => onEditService(s)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-brand-subtle hover:text-brand-text"
                    title="Editar serviço"
                  >
                    <i className="ph ph-pencil-simple text-xs" aria-hidden="true"></i>
                    Editar
                  </button>
                )}
                {onDeleteService && canCreateServices && (
                  <button
                    type="button"
                    onClick={() => onDeleteService(s.id, s.name)}
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    Excluir
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onToggleActive(s.id, s.isActive)}
                  className="cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold text-content-secondary transition-colors hover:bg-surface-raised hover:text-brand-text"
                >
                  {s.isActive ? 'Pausar' : 'Reativar'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
