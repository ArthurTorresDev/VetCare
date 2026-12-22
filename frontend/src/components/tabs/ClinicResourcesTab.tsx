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
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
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
    <div className="space-y-3">
      <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm md:flex-row md:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
            <i className="ph ph-buildings text-lg text-emerald-600" aria-hidden="true" />
            Consultórios & Salas
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
            Cadastre os consultórios e salas da clínica para vinculá-los aos agendamentos.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block text-xs font-bold text-slate-700">
              {resources.length} {resources.length === 1 ? 'sala' : 'salas'}
            </span>
            <span className="text-[11px] text-emerald-600 font-medium">
              {availableCount} {availableCount === 1 ? 'disponível' : 'disponíveis'}
            </span>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
          >
            <i className="ph ph-plus-circle text-base" aria-hidden="true" /> Nova Sala / Consultório
          </button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <div className="flex flex-col gap-2.5 lg:flex-row">
          <div className="relative flex-1">
            <i
              className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, consultório, descrição ou observações..."
              aria-label="Pesquisar consultórios e salas"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-xs text-slate-700 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'TODOS' | ClinicResourceStatus)}
            aria-label="Filtrar por status"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="TODOS">Todos os status</option>
            <option value="DISPONIVEL">Disponível</option>
            <option value="INDISPONIVEL">Indisponível</option>
            <option value="EM_MANUTENCAO">Em manutenção</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-white text-sm text-slate-400 shadow-sm">
          <i className="ph ph-spinner animate-spin text-3xl text-emerald-500" aria-hidden="true" />
          Carregando consultórios e salas...
        </div>
      ) : resources.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <i className="ph ph-door-open text-2xl" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-600">
            Nenhum consultório ou sala cadastrado ainda.
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
            Registre seus consultórios e salas para poder selecioná-los no agendamento.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
          >
            <i className="ph ph-plus-circle" aria-hidden="true" /> Cadastrar primeira sala
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-bold text-slate-600">
            Nenhum consultório ou sala corresponde aos filtros aplicados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((item) => {
            const statusMeta = STATUS_META[item.status] || STATUS_META.DISPONIVEL;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      <i className="ph ph-door-open text-xs text-emerald-600" />
                      Sala
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800">{item.name}</h3>
                  {item.officeName && (
                    <p className="mt-0.5 text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                      <i className="ph ph-map-pin text-xs" />
                      {item.officeName}
                    </p>
                  )}

                  {item.description && (
                    <p className="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600">
                    <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                      <span className="text-slate-400 block">Capacidade</span>
                      <strong className="text-slate-700">
                        {item.capacity !== undefined ? `${item.capacity} pessoa(s)` : 'Não informada'}
                      </strong>
                    </div>
                  </div>

                  {item.notes && (
                    <p className="mt-2.5 text-[11px] text-slate-500 italic bg-slate-50/70 rounded-lg p-2 border border-slate-100 line-clamp-2">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    aria-label={`Editar ${item.name}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <i className="ph ph-pencil-simple" aria-hidden="true" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    aria-label={`Excluir ${item.name}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    <i className="ph ph-trash" aria-hidden="true" /> Excluir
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
