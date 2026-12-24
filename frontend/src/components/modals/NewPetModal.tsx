'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ClientWithPets } from '../../types/index';
import {
  PET_SPECIES_SUGGESTIONS,
  getBreedSuggestionsForSpecies,
} from '../../data/petSpeciesCatalog';

const CUSTOM_SPECIES_OPTION = '__CUSTOM_SPECIES__';
const CUSTOM_BREED_OPTION = '__CUSTOM_BREED__';
const STANDARD_SPECIES = PET_SPECIES_SUGGESTIONS.filter((item) => item !== 'Outro');

interface NewPetModalProps {
  selectedTutor: ClientWithPets | null;
  isEditing?: boolean;
  onClose: () => void;
  name: string;
  setName: (val: string) => void;
  species: string;
  setSpecies: (val: string) => void;
  breed: string;
  setBreed: (val: string) => void;
  sex: 'Macho' | 'Fêmea';
  setSex: (val: 'Macho' | 'Fêmea') => void;
  birthDate: string;
  setBirthDate: (val: string) => void;
  weightKg: string;
  setWeightKg: (val: string) => void;
  notes: string;
  setNotes: (val: string) => void;
  submitting: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

export const NewPetModal: React.FC<NewPetModalProps> = ({
  selectedTutor,
  isEditing = false,
  onClose,
  name,
  setName,
  species,
  setSpecies,
  breed,
  setBreed,
  sex,
  setSex,
  birthDate,
  setBirthDate,
  weightKg,
  setWeightKg,
  notes,
  setNotes,
  submitting,
  error,
  onSubmit,
}) => {
  const [isCustomSpecies, setIsCustomSpecies] = useState(false);
  const [isCustomBreed, setIsCustomBreed] = useState(false);

  const isKnownSpecies = useMemo(
    () =>
      STANDARD_SPECIES.some(
        (item) => item.toLowerCase() === species.trim().toLowerCase(),
      ),
    [species],
  );

  const speciesSelectValue =
    isCustomSpecies || (species.trim() !== '' && !isKnownSpecies)
      ? CUSTOM_SPECIES_OPTION
      : STANDARD_SPECIES.find(
          (item) => item.toLowerCase() === species.trim().toLowerCase(),
        ) || 'Cão';

  const breedSuggestions = useMemo(
    () => getBreedSuggestionsForSpecies(species),
    [species],
  );

  const matchedBreed = useMemo(
    () =>
      breedSuggestions.find(
        (item) => item.toLowerCase() === breed.trim().toLowerCase(),
      ),
    [breedSuggestions, breed],
  );

  const breedSelectValue =
    isCustomBreed || (breed.trim() !== '' && !matchedBreed)
      ? CUSTOM_BREED_OPTION
      : matchedBreed || '';

  useEffect(() => {
    if (!selectedTutor) {
      setIsCustomSpecies(false);
      setIsCustomBreed(false);
      return;
    }
    setIsCustomSpecies(species.trim() !== '' && !isKnownSpecies);
    setIsCustomBreed(breed.trim() !== '' && !matchedBreed);
    // Sincroniza modo manual apenas ao abrir/trocar o pet do modal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTutor?.id, isEditing]);

  useEffect(() => {
    if (!selectedTutor) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTutor, submitting, onClose]);

  if (!selectedTutor) return null;

  const fieldClass =
    'mt-1 w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-content-primary placeholder:text-content-muted transition-colors hover:border-line-strong focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm modal-backdrop-enter"
    >
      <div className="my-auto max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-modal sm:p-7 modal-panel-enter">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text border border-brand-border/60">
              <i className="ph-fill ph-paw-print text-xl" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="pet-modal-title"
                className="font-display text-lg font-extrabold tracking-tight text-content-strong"
              >
                {isEditing ? 'Editar Dados do Pet' : 'Cadastrar Novo Pet'}
              </h3>
              <p className="text-xs text-content-secondary">
                Tutor: <strong className="font-semibold text-content-primary">{selectedTutor.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Fechar formulário"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-surface-muted text-content-muted transition-colors hover:bg-surface-raised hover:text-content-primary disabled:opacity-50"
          >
            <i className="ph ph-x text-base" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <i className="ph-fill ph-warning-circle shrink-0 text-base text-rose-500" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="pet-name" className="text-xs font-semibold text-content-secondary">
              Nome do Animal <span className="text-rose-500">*</span>
            </label>
            <input
              id="pet-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Rex, Thor, Mel..."
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pet-species" className="text-xs font-semibold text-content-secondary">
                Espécie
              </label>
              <select
                id="pet-species"
                value={speciesSelectValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === CUSTOM_SPECIES_OPTION) {
                    setIsCustomSpecies(true);
                    setSpecies('');
                    setIsCustomBreed(false);
                    setBreed('');
                  } else {
                    setIsCustomSpecies(false);
                    setSpecies(val);
                    setIsCustomBreed(false);
                    setBreed('');
                  }
                }}
                className={fieldClass}
              >
                {STANDARD_SPECIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value={CUSTOM_SPECIES_OPTION}>Outra (digitar manualmente)...</option>
              </select>
            </div>

            <div>
              <label htmlFor="pet-sex" className="text-xs font-semibold text-content-secondary">
                Sexo
              </label>
              <select
                id="pet-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value as 'Macho' | 'Fêmea')}
                className={fieldClass}
              >
                <option value="Macho">Macho</option>
                <option value="Fêmea">Fêmea</option>
              </select>
            </div>
          </div>

          {speciesSelectValue === CUSTOM_SPECIES_OPTION && (
            <div>
              <label htmlFor="pet-species-custom" className="text-xs font-semibold text-content-secondary">
                Qual espécie? <span className="text-rose-500">*</span>
              </label>
              <input
                id="pet-species-custom"
                type="text"
                required
                maxLength={50}
                value={species}
                onChange={(e) => setSpecies(e.target.value)}
                placeholder="Ex: Ouriço, Mini Vaca, Arara..."
                autoFocus
                className={fieldClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="pet-breed" className="text-xs font-semibold text-content-secondary">
              Raça
            </label>
            <select
              id="pet-breed"
              value={breedSelectValue}
              onChange={(e) => {
                const val = e.target.value;
                if (val === CUSTOM_BREED_OPTION) {
                  setIsCustomBreed(true);
                  setBreed('');
                } else {
                  setIsCustomBreed(false);
                  setBreed(val);
                }
              }}
              className={fieldClass}
            >
              <option value="">Selecione uma raça...</option>
              {breedSuggestions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
              <option value={CUSTOM_BREED_OPTION}>Outra (digitar manualmente)...</option>
            </select>
            {breedSelectValue === CUSTOM_BREED_OPTION && (
              <input
                type="text"
                maxLength={80}
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Digite a raça manualmente..."
                autoFocus
                className={`${fieldClass} mt-2`}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pet-birthdate" className="text-xs font-semibold text-content-secondary">
                Nascimento
              </label>
              <input
                id="pet-birthdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className={`${fieldClass} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="pet-weight" className="text-xs font-semibold text-content-secondary">
                Peso (kg)
              </label>
              <input
                id="pet-weight"
                type="number"
                step="0.1"
                min="0"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="Ex: 12.5"
                className={`${fieldClass} tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pet-notes" className="text-xs font-semibold text-content-secondary">
              Observações Clínicas
            </label>
            <textarea
              id="pet-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Alergias, temperamento, restrições..."
              className={fieldClass}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="cursor-pointer rounded-xl border border-line bg-surface px-4 py-2.5 text-xs font-bold text-content-secondary transition-colors hover:bg-surface-raised disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="vc-tactile inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white shadow-brand transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60"
            >
              {submitting && <i className="ph ph-spinner animate-spin text-sm" aria-hidden="true" />}
              {submitting ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Salvar Pet do Tutor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
