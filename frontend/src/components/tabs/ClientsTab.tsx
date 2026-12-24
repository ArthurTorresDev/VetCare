'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Pet } from '@vetcare/shared';
import { ClientWithPets } from '../../types/index';
import { ClientCard } from '../clientes/ClientCard';

const PAGE_SIZE = 15;

type PetPresenceFilter = 'TODOS' | 'COM_PETS' | 'SEM_PETS';
type SpeciesFilter = 'TODAS' | 'Cão' | 'Gato' | 'Ave' | 'Outro';
type SortOption = 'RECENTES' | 'NOME_AZ' | 'MAIS_PETS';

interface ClientsTabProps {
  clientes: ClientWithPets[];
  loading?: boolean;
  onOpenNewTutorModal: () => void;
  onOpenNewPetModal: (client: ClientWithPets) => void;
  onScheduleForClient: (client: ClientWithPets) => void;
  onEditClient?: (client: ClientWithPets) => void;
  onEditPet?: (client: ClientWithPets, pet: Pet) => void;
  onDeletePet?: (client: ClientWithPets, pet: Pet) => void;
  onDeleteClient?: (id: string, name: string) => void;
}

const SELECT_CLASS =
  'cursor-pointer rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-semibold text-content-primary transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

export const ClientsTab: React.FC<ClientsTabProps> = ({
  clientes,
  loading = false,
  onOpenNewTutorModal,
  onOpenNewPetModal,
  onScheduleForClient,
  onEditClient,
  onEditPet,
  onDeletePet,
  onDeleteClient,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState<SpeciesFilter>('TODAS');
  const [petPresence, setPetPresence] = useState<PetPresenceFilter>('TODOS');
  const [sortBy, setSortBy] = useState<SortOption>('RECENTES');
  const [currentPage, setCurrentPage] = useState(1);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    speciesFilter !== 'TODAS' ||
    petPresence !== 'TODOS' ||
    sortBy !== 'RECENTES';

  const filteredClientes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    const filtered = clientes.filter((c) => {
      if (petPresence === 'COM_PETS' && c.pets.length === 0) return false;
      if (petPresence === 'SEM_PETS' && c.pets.length > 0) return false;

      if (speciesFilter !== 'TODAS') {
        const hasSpecies = c.pets.some(
          (p) => p.species.toLowerCase() === speciesFilter.toLowerCase(),
        );
        if (!hasSpecies) return false;
      }

      if (q) {
        const tutorMatches =
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (c.cpf && c.cpf.toLowerCase().includes(q)) ||
          (qDigits.length >= 2 &&
            (c.phone.replace(/\D/g, '').includes(qDigits) ||
              (c.cpf ? c.cpf.replace(/\D/g, '').includes(qDigits) : false)));

        const petMatches = c.pets.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.species.toLowerCase().includes(q) ||
            (p.breed && p.breed.toLowerCase().includes(q)),
        );

        if (!tutorMatches && !petMatches) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'NOME_AZ') {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (sortBy === 'MAIS_PETS') {
      sorted.sort((a, b) => b.pets.length - a.pets.length);
    } else {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return sorted;
  }, [clientes, searchQuery, speciesFilter, petPresence, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredClientes.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, speciesFilter, petPresence, sortBy]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedClientes = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredClientes.slice(start, start + PAGE_SIZE);
  }, [filteredClientes, currentPage]);

  const startIndex = filteredClientes.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(currentPage * PAGE_SIZE, filteredClientes.length);

  const resetFilters = () => {
    setSearchQuery('');
    setSpeciesFilter('TODAS');
    setPetPresence('TODOS');
    setSortBy('RECENTES');
  };

  if (loading) {
    return (
      <div
        className="flex min-h-56 items-center justify-center gap-3 rounded-2xl border border-line bg-surface text-sm text-content-muted shadow-card"
        role="status"
        aria-live="polite"
      >
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-border border-t-brand-primary" />
        Carregando tutores e pets...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-users text-xl" aria-hidden="true"></i>
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-content-strong sm:text-xl">
              Tutores & Pets cadastrados
            </h2>
            <p className="mt-0.5 text-xs text-content-secondary sm:text-sm">
              Gerencie clientes, contatos e vincule os animais individualmente a cada tutor.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <div className="hidden text-right sm:block">
            <span className="block font-display text-sm font-bold text-content-strong">
              {clientes.length} {clientes.length === 1 ? 'tutor' : 'tutores'}
            </span>
            <span className="text-xs font-medium text-brand-text">
              {clientes.reduce((acc, c) => acc + c.pets.length, 0)} pets vinculados
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenNewTutorModal}
            className="vc-tactile flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-xs font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
          >
            <i className="ph ph-user-plus text-base" aria-hidden="true"></i>
            Novo Tutor
          </button>
        </div>
      </section>

      {/* Barra de Pesquisa e Filtros */}
      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <i
              className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-content-muted"
              aria-hidden="true"
            ></i>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por tutor, telefone, CPF, e-mail, nome do pet ou raça..."
              aria-label="Pesquisar tutores e pets"
              className="w-full rounded-xl border border-line bg-surface-muted py-2.5 pl-10 pr-9 text-xs text-content-primary placeholder:text-content-muted transition-all hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-content-muted hover:text-content-primary"
                aria-label="Limpar pesquisa"
              >
                <i className="ph ph-x text-xs" aria-hidden="true"></i>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={speciesFilter}
              onChange={(e) => setSpeciesFilter(e.target.value as SpeciesFilter)}
              aria-label="Filtrar por espécie do pet"
              className={SELECT_CLASS}
            >
              <option value="TODAS">Todas as espécies</option>
              <option value="Cão">Cão</option>
              <option value="Gato">Gato</option>
              <option value="Ave">Ave</option>
              <option value="Outro">Outro</option>
            </select>

            <select
              value={petPresence}
              onChange={(e) => setPetPresence(e.target.value as PetPresenceFilter)}
              aria-label="Filtrar por vínculo de pets"
              className={SELECT_CLASS}
            >
              <option value="TODOS">Todos os tutores</option>
              <option value="COM_PETS">Com pets vinculados</option>
              <option value="SEM_PETS">Sem pets</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar tutores"
              className={SELECT_CLASS}
            >
              <option value="RECENTES">Mais recentes</option>
              <option value="NOME_AZ">Nome (A–Z)</option>
              <option value="MAIS_PETS">Mais pets</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised"
              >
                <i className="ph ph-funnel-x text-sm" aria-hidden="true"></i>
                Limpar
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-content-muted">
          <span>
            {filteredClientes.length === 0
              ? 'Nenhum registro encontrado'
              : `Mostrando ${startIndex}–${endIndex} de ${filteredClientes.length} ${
                  filteredClientes.length === 1 ? 'tutor' : 'tutores'
                }`}
            {hasActiveFilters && filteredClientes.length !== clientes.length
              ? ` (filtrado de ${clientes.length})`
              : ''}
          </span>
          <span>15 por página</span>
        </div>
      </section>

      {/* Lista / Estado Vazio */}
      {clientes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center shadow-card">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
            <i className="ph ph-user text-2xl" aria-hidden="true"></i>
          </div>
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum tutor encontrado.
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Cadastre os clientes para poder vincular seus respectivos pets e criar agendamentos.
          </p>
          <button
            type="button"
            onClick={onOpenNewTutorModal}
            className="vc-tactile mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-xs font-bold text-white shadow-brand transition hover:bg-brand-hover"
          >
            <i className="ph ph-user-plus" aria-hidden="true"></i>
            Cadastrar Primeiro Tutor
          </button>
        </div>
      ) : filteredClientes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center shadow-card">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-raised text-content-muted">
            <i className="ph ph-magnifying-glass text-2xl" aria-hidden="true"></i>
          </div>
          <p className="font-display text-base font-bold text-content-strong">
            Nenhum tutor ou pet corresponde aos filtros aplicados.
          </p>
          <p className="mt-1 text-xs text-content-secondary">
            Tente ajustar os termos da busca ou limpar os filtros selecionados.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-surface-raised px-4 py-2 text-xs font-bold text-content-primary transition-colors hover:bg-surface"
          >
            <i className="ph ph-funnel-x" aria-hidden="true"></i>
            Limpar Filtros
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {paginatedClientes.map((c) => (
              <ClientCard
                key={c.id}
                client={c}
                onAddPet={onOpenNewPetModal}
                onScheduleForClient={onScheduleForClient}
                onEditClient={onEditClient}
                onEditPet={onEditPet}
                onDeletePet={onDeletePet}
                onDeleteClient={onDeleteClient}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Paginação de tutores"
              className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-3.5 shadow-card sm:flex-row"
            >
              <span className="text-xs text-content-secondary">
                Página <strong className="text-content-strong">{currentPage}</strong> de{' '}
                <strong className="text-content-strong">{totalPages}</strong>
              </span>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <i className="ph ph-caret-left text-xs" aria-hidden="true"></i>
                  Anterior
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (page) =>
                      page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1,
                  )
                  .reduce<(number | 'ellipsis')[]>((acc, page, idx, arr) => {
                    if (idx > 0 && page - arr[idx - 1] > 1) {
                      acc.push('ellipsis');
                    }
                    acc.push(page);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="px-2 text-xs text-content-muted">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        aria-current={currentPage === item ? 'page' : undefined}
                        className={`h-8 min-w-[32px] cursor-pointer rounded-xl px-2.5 text-xs font-bold transition-colors ${
                          currentPage === item
                            ? 'bg-brand-primary text-white shadow-brand'
                            : 'border border-line text-content-secondary hover:bg-surface-raised'
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Próxima
                  <i className="ph ph-caret-right text-xs" aria-hidden="true"></i>
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
