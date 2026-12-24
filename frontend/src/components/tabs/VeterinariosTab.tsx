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
    <div className="space-y-4">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-user-list text-xl" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Equipe veterinária
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs text-content-secondary sm:text-sm">
              Gerencie os profissionais da clínica, seus registros no CRMV e dados de contato.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block font-display text-sm font-bold text-content-strong">
              {veterinarios.length} {veterinarios.length === 1 ? 'veterinário' : 'veterinários'}
            </span>
            <span className="text-xs text-content-muted">cadastrados</span>
          </div>
          <button
            type="button"
            onClick={onCreate}
            className="vc-tactile inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
          >
            <i className="ph ph-user-plus text-base" aria-hidden="true" />
            Novo Veterinário
          </button>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="relative">
          <i
            className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-content-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, CRMV, telefone ou e-mail..."
            aria-label="Pesquisar veterinários"
            className="w-full rounded-xl border border-line bg-surface-muted py-2.5 pl-10 pr-10 text-xs text-content-primary placeholder:text-content-muted transition-all hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpar pesquisa"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-content-muted transition-colors hover:text-content-primary"
            >
              <i className="ph ph-x text-xs" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-content-muted">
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
        <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface text-sm text-content-muted shadow-card">
          <i className="ph ph-spinner animate-spin text-3xl text-brand" aria-hidden="true" />
          Carregando veterinários...
        </div>
      ) : veterinarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-user-list text-2xl" aria-hidden="true" />
          </div>
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum veterinário cadastrado.
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-content-secondary">
            Cadastre os profissionais para manter os dados da equipe organizados em um só lugar.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="vc-tactile mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover"
          >
            <i className="ph ph-user-plus" aria-hidden="true" />
            Cadastrar primeiro veterinário
          </button>
        </div>
      ) : filteredVeterinarios.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center shadow-card sm:p-12">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-raised text-content-muted">
            <i className="ph ph-magnifying-glass text-2xl" aria-hidden="true" />
          </div>
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum veterinário corresponde à busca.
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Tente outro nome, CRMV ou dado de contato.
          </p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-4 cursor-pointer rounded-xl border border-line bg-surface-raised px-4 py-2 text-xs font-bold text-content-primary transition-colors hover:bg-surface"
          >
            Limpar pesquisa
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleVeterinarios.map((veterinario) => (
              <article
                key={veterinario.id}
                className="vc-tactile group flex min-w-0 flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
              >
                <div>
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-border bg-brand-subtle font-display text-lg font-extrabold uppercase text-brand-text">
                        {veterinario.nome.trim().slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-sm font-bold text-content-strong transition-colors group-hover:text-brand-text">
                          {veterinario.nome}
                        </h3>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-subtle px-2.5 py-0.5 text-[11px] font-bold text-brand-text">
                          <i className="ph ph-identification-card" aria-hidden="true" />
                          {veterinario.crmv}
                        </span>
                        {veterinario.especialidade && (
                          <p className="mt-1 truncate text-xs font-medium text-content-secondary">
                            {veterinario.especialidade}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-content-muted">
                      <i className="ph ph-stethoscope text-base" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="space-y-2 border-t border-line pt-3 text-xs">
                    <a
                      href={`mailto:${veterinario.email}`}
                      className="flex min-w-0 items-center gap-2 text-content-secondary transition-colors hover:text-brand-text"
                    >
                      <i className="ph ph-envelope text-base text-content-muted" aria-hidden="true" />
                      <span className="truncate">{veterinario.email}</span>
                    </a>
                    {veterinario.telefone ? (
                      <a
                        href={`tel:${veterinario.telefone.replace(/\D/g, '')}`}
                        className="flex items-center gap-2 text-content-secondary transition-colors hover:text-brand-text"
                      >
                        <i className="ph ph-phone text-base text-content-muted" aria-hidden="true" />
                        {veterinario.telefone}
                      </a>
                    ) : (
                      <p className="flex items-center gap-2 text-content-muted">
                        <i className="ph ph-phone text-base" aria-hidden="true" />
                        Telefone não informado
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-3">
                  <button
                    type="button"
                    onClick={() => onEdit(veterinario)}
                    aria-label={`Editar ${veterinario.nome}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-brand-subtle hover:text-brand-text"
                  >
                    <i className="ph ph-pencil-simple" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(veterinario)}
                    aria-label={`Excluir ${veterinario.nome}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                  >
                    <i className="ph ph-trash" aria-hidden="true" />
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Paginação de veterinários"
              className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-3.5 shadow-card sm:flex-row"
            >
              <span className="text-xs text-content-secondary">
                Página <strong className="text-content-strong">{page}</strong> de{' '}
                <strong className="text-content-strong">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <i className="ph ph-caret-left" aria-hidden="true" /> Anterior
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-40"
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
