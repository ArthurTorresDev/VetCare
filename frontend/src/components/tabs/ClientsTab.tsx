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
      sorted.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    return sorted;
  }, [clientes, searchQuery, speciesFilter, petPresence, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredClientes.length / PAGE_SIZE));

  // Volta para a página 1 quando os filtros mudam
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, speciesFilter, petPresence, sortBy]);

  // Garante que currentPage nunca ultrapasse totalPages após exclusões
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
      <div className="flex min-h-56 items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-400" role="status" aria-live="polite">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-100 border-t-emerald-600" />
        Carregando tutores e pets...
      </div>
    );
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 sm:p-4 mb-3 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <i className="ph ph-users text-emerald-600 text-lg"></i>
            Acompanhe aqui os seus Tutores e Pets cadastrados
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Gerencie o cadastro de clientes, dados de contato e vincule animais individualmente a cada um.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-xs font-bold text-slate-700 block">
              {clientes.length} tutores
            </span>
            <span className="text-[11px] text-slate-400">
              {clientes.reduce((acc, c) => acc + c.pets.length, 0)} pets vinculados
            </span>
          </div>

          <button
            onClick={onOpenNewTutorModal}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-emerald-500/20 shrink-0"
          >
            <i className="ph ph-user-plus text-base"></i> Novo Tutor
          </button>
        </div>
      </div>

      {/* Barra de Pesquisa e Filtros */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 mb-3.5 shadow-sm space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Busca textual */}
          <div className="relative flex-1">
            <i className="ph ph-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-base"></i>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por tutor, telefone, CPF, e-mail, nome do pet ou raça..."
              aria-label="Pesquisar tutores e pets"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-10 pr-9 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                aria-label="Limpar pesquisa"
              >
                <i className="ph ph-x text-xs"></i>
              </button>
            )}
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={speciesFilter}
              onChange={(e) => setSpeciesFilter(e.target.value as SpeciesFilter)}
              aria-label="Filtrar por espécie do pet"
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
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
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="TODOS">Todos os tutores</option>
              <option value="COM_PETS">Com pets vinculados</option>
              <option value="SEM_PETS">Sem pets</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Ordenar tutores"
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="RECENTES">Mais recentes</option>
              <option value="NOME_AZ">Nome (A–Z)</option>
              <option value="MAIS_PETS">Mais pets</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <i className="ph ph-funnel-x text-sm"></i>
                Limpar
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
          <span>
            {filteredClientes.length === 0
              ? 'Nenhum registro encontrado'
              : `Mostrando ${startIndex}–${endIndex} de ${filteredClientes.length} ${filteredClientes.length === 1 ? 'tutor' : 'tutores'
              }`}
            {hasActiveFilters && filteredClientes.length !== clientes.length
              ? ` (filtrado de ${clientes.length})`
              : ''}
          </span>
          <span>15 por página</span>
        </div>
      </div>

      {/* Lista / Estado Vazio */}
      {clientes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 border-dashed p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <i className="ph ph-user text-2xl"></i>
          </div>
          <p className="text-slate-600 font-bold text-sm">Nenhum tutor encontrado.</p>
          <p className="text-slate-400 text-xs mt-1">
            Cadastre os clientes para poder vincular seus respectivos pets e criar agendamentos.
          </p>
          <button
            onClick={onOpenNewTutorModal}
            className="mt-4 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <i className="ph ph-user-plus"></i> + Cadastrar Primeiro Tutor
          </button>
        </div>
      ) : filteredClientes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 border-dashed p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <i className="ph ph-magnifying-glass text-2xl"></i>
          </div>
          <p className="text-slate-600 font-bold text-sm">
            Nenhum tutor ou pet corresponde aos filtros aplicados.
          </p>
          <p className="text-slate-400 text-xs mt-1">
            Tente ajustar os termos da busca ou limpar os filtros selecionados.
          </p>
          <button
            onClick={resetFilters}
            className="mt-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <i className="ph ph-funnel-x"></i> Limpar Filtros
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5">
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

          {/* Paginação (15 por página) */}
          {totalPages > 1 && (
            <nav
              aria-label="Paginação de tutores"
              className="mt-6 bg-white rounded-xl border border-slate-200/80 px-4 py-3 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3"
            >
              <span className="text-xs text-slate-500">
                Página <strong className="text-slate-700">{currentPage}</strong> de{' '}
                <strong className="text-slate-700">{totalPages}</strong>
              </span>

              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors inline-flex items-center gap-1"
                >
                  <i className="ph ph-caret-left text-xs"></i>
                  Anterior
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1,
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
                      <span key={`e-${idx}`} className="px-2 text-xs text-slate-400">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCurrentPage(item)}
                        aria-current={currentPage === item ? 'page' : undefined}
                        className={`min-w-[32px] h-8 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${currentPage === item
                          ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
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
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors inline-flex items-center gap-1"
                >
                  Próxima
                  <i className="ph ph-caret-right text-xs"></i>
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
};
