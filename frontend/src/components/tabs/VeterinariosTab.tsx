'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Veterinario } from '@vetcare/shared';

const PAGE_SIZE = 12;

interface VeterinariosTabProps {
  veterinarios: Veterinario[];
  loading?: boolean;
  onCreate: () => void;
  onEdit: (veterinario: Veterinario) => void;
  onDelete: (veterinario: Veterinario) => void;
}

export const VeterinariosTab: React.FC<VeterinariosTabProps> = ({
  veterinarios,
  loading = false,
  onCreate,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filteredVeterinarios = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR');
    return [...veterinarios]
      .filter(
        (veterinario) =>
          !query ||
          [
            veterinario.nome,
            veterinario.crmv,
            veterinario.especialidade ?? '',
            veterinario.email,
            veterinario.telefone ?? '',
          ].some((value) => value.toLocaleLowerCase('pt-BR').includes(query)),
      )
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [veterinarios, search]);

  const totalPages = Math.max(1, Math.ceil(filteredVeterinarios.length / PAGE_SIZE));
  useEffect(() => setPage(1), [search]);
  useEffect(() => setPage((current) => Math.min(current, totalPages)), [totalPages]);

  const visibleVeterinarios = filteredVeterinarios.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const firstItem = filteredVeterinarios.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastItem = Math.min(page * PAGE_SIZE, filteredVeterinarios.length);

  return (
    <div className="space-y-3">
      <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-sm md:flex-row md:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
            <i className="ph ph-stethoscope text-lg text-emerald-600" aria-hidden="true" /> Equipe
            veterinária
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
            Gerencie os profissionais da clínica, seus registros no CRMV e dados de contato.
          </p>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block text-xs font-bold text-slate-700">
              {veterinarios.length} {veterinarios.length === 1 ? 'veterinário' : 'veterinários'}
            </span>
            <span className="text-[11px] text-slate-400">cadastrados</span>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/20 transition-colors hover:bg-emerald-600"
          >
            <i className="ph ph-user-plus text-base" aria-hidden="true" /> Novo Veterinário
          </button>
        </div>
      </section>

      <section className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
        <div className="relative">
          <i
            className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, CRMV, telefone ou e-mail..."
            aria-label="Pesquisar veterinários"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-xs text-slate-700 placeholder:text-slate-400 transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar pesquisa"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition-colors hover:text-slate-700"
            >
              <i className="ph ph-x text-xs" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span>
            {filteredVeterinarios.length
              ? `Mostrando ${firstItem}–${lastItem} de ${filteredVeterinarios.length} veterinários`
              : 'Nenhum registro encontrado'}
            {search && filteredVeterinarios.length !== veterinarios.length
              ? ` (de ${veterinarios.length})`
              : ''}
          </span>
          <span>{PAGE_SIZE} por página</span>
        </div>
      </section>

      {loading ? (
        <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-white text-sm text-slate-400 shadow-sm">
          <i className="ph ph-spinner animate-spin text-3xl text-emerald-500" aria-hidden="true" />
          Carregando veterinários...
        </div>
      ) : veterinarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <i className="ph ph-user-list text-2xl" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-600">Nenhum veterinário cadastrado.</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
            Cadastre os profissionais para manter os dados da equipe organizados em um só lugar.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
          >
            <i className="ph ph-user-plus" aria-hidden="true" /> Cadastrar primeiro veterinário
          </button>
        </div>
      ) : filteredVeterinarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <i className="ph ph-magnifying-glass text-2xl" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-600">
            Nenhum veterinário corresponde à busca.
          </p>
          <p className="mt-1 text-xs text-slate-400">Tente outro nome, CRMV ou dado de contato.</p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-4 rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
          >
            Limpar pesquisa
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleVeterinarios.map((veterinario) => (
              <article
                key={veterinario.id}
                className="group flex min-w-0 flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 text-base font-bold uppercase text-emerald-700">
                        {veterinario.nome.trim().slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-800 transition-colors group-hover:text-emerald-700">
                          {veterinario.nome}
                        </h3>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <i className="ph ph-identification-card" aria-hidden="true" />
                          {veterinario.crmv}
                        </span>
                        {veterinario.especialidade && (
                          <p className="mt-1 truncate text-[11px] font-medium text-slate-500">
                            {veterinario.especialidade}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                      <i className="ph ph-stethoscope text-lg" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                    <a
                      href={`mailto:${veterinario.email}`}
                      className="flex min-w-0 items-center gap-2 text-slate-600 transition-colors hover:text-emerald-700"
                    >
                      <i className="ph ph-envelope text-base text-slate-400" aria-hidden="true" />
                      <span className="truncate">{veterinario.email}</span>
                    </a>
                    {veterinario.telefone ? (
                      <a
                        href={`tel:${veterinario.telefone.replace(/\D/g, '')}`}
                        className="flex items-center gap-2 text-slate-600 transition-colors hover:text-emerald-700"
                      >
                        <i className="ph ph-phone text-base text-slate-400" aria-hidden="true" />
                        {veterinario.telefone}
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-slate-400">
                        <i className="ph ph-phone text-base" aria-hidden="true" />
                        Telefone não informado
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onEdit(veterinario)}
                    aria-label={`Editar ${veterinario.nome}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <i className="ph ph-pencil-simple" aria-hidden="true" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(veterinario)}
                    aria-label={`Excluir ${veterinario.nome}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    <i className="ph ph-trash" aria-hidden="true" /> Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Paginação de veterinários"
              className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:flex-row"
            >
              <span className="text-xs text-slate-500">
                Página <strong className="text-slate-700">{page}</strong> de{' '}
                <strong className="text-slate-700">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <i className="ph ph-caret-left" aria-hidden="true" /> Anterior
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Próxima <i className="ph ph-caret-right" aria-hidden="true" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
