'use client';

import React, { useMemo, useState } from 'react';
import type { ClinicResourceStatus, ClinicRoomResource } from '@vetcare/shared';

interface ClinicResourcesTabProps {
  resources: ClinicRoomResource[];
  loading?: boolean;
  onCreate: () => void;
  onEdit: (resource: ClinicRoomResource) => void;
  onDelete: (resource: ClinicRoomResource) => void;
}

const STATUS_META: Record<ClinicResourceStatus, { label: string; className: string }> = {
  DISPONIVEL: {
    label: 'Disponível',
    className: 'bg-brand-subtle text-brand-text border-brand-border',
  },
  INDISPONIVEL: {
    label: 'Indisponível',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  EM_MANUTENCAO: {
    label: 'Em manutenção',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export const ClinicResourcesTab: React.FC<ClinicResourcesTabProps> = ({
  resources,
  loading = false,
  onCreate,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TODOS' | ClinicResourceStatus>('TODOS');

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('pt-BR');
    return resources.filter((item) => {
      if (statusFilter !== 'TODOS' && item.status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.name,
          item.officeName ?? '',
          item.description ?? '',
          item.notes ?? '',
        ]
          .join(' ')
          .toLocaleLowerCase('pt-BR');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, search, statusFilter]);

  const availableCount = resources.filter((r) => r.status === 'DISPONIVEL').length;

  return (
    <div className="space-y-4">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-buildings text-xl" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Consultórios & Salas
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs text-content-secondary sm:text-sm">
              Cadastre os consultórios e salas da clínica para vinculá-los aos agendamentos.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block font-display text-sm font-bold text-content-strong">
              {resources.length} {resources.length === 1 ? 'sala' : 'salas'}
            </span>
            <span className="text-xs font-medium text-brand-text">
              {availableCount} {availableCount === 1 ? 'disponível' : 'disponíveis'}
            </span>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="vc-tactile inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
          >
            <i className="ph ph-plus-circle text-base" aria-hidden="true" />
            Nova Sala / Consultório
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-2.5 lg:flex-row">
          <div className="relative flex-1">
            <i
              className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-content-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, consultório, descrição ou observações..."
              aria-label="Pesquisar consultórios e salas"
              className="w-full rounded-xl border border-line bg-surface-muted py-2.5 pl-10 pr-9 text-xs text-content-primary placeholder:text-content-muted transition-all hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'TODOS' | ClinicResourceStatus)}
            aria-label="Filtrar por status"
            className="cursor-pointer rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          >
            <option value="TODOS">Todos os status</option>
            <option value="DISPONIVEL">Disponível</option>
            <option value="INDISPONIVEL">Indisponível</option>
            <option value="EM_MANUTENCAO">Em manutenção</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface text-sm text-content-muted shadow-card">
          <i className="ph ph-spinner animate-spin text-3xl text-brand" aria-hidden="true" />
          Carregando consultórios e salas...
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-door-open text-2xl" aria-hidden="true" />
          </div>
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum consultório ou sala cadastrado ainda.
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-content-secondary">
            Registre seus consultórios e salas para poder selecioná-los no agendamento.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="vc-tactile mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover"
          >
            <i className="ph ph-plus-circle" aria-hidden="true" />
            Cadastrar primeira sala
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card">
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum consultório ou sala corresponde aos filtros aplicados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((item) => {
            const statusMeta = STATUS_META[item.status] || STATUS_META.DISPONIVEL;

            return (
              <article
                key={item.id}
                className="vc-tactile flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-raised px-2.5 py-0.5 text-[11px] font-bold text-content-primary">
                      <i className="ph ph-door-open text-xs text-brand-text" aria-hidden="true" />
                      Sala
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-content-strong">
                    {item.name}
                  </h3>
                  {item.officeName && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-brand-text">
                      <i className="ph ph-map-pin text-xs" aria-hidden="true" />
                      {item.officeName}
                    </p>
                  )}

                  {item.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-content-secondary">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-3 border-t border-line pt-3 text-xs text-content-secondary">
                    <div className="rounded-xl border border-line bg-surface-muted px-3 py-2">
                      <span className="block text-[11px] text-content-muted">Capacidade</span>
                      <strong className="font-display text-content-strong">
                        {item.capacity !== undefined
                          ? `${item.capacity} pessoa(s)`
                          : 'Não informada'}
                      </strong>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="mt-2.5 line-clamp-2 rounded-xl border border-line bg-surface-muted p-2.5 text-[11px] italic text-content-secondary">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Editar ${item.name}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-brand-subtle hover:text-brand-text"
                  >
                    <i className="ph ph-pencil-simple" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    aria-label={`Excluir ${item.name}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    <i className="ph ph-trash" aria-hidden="true" />
                    Excluir
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
