import { useState, useCallback } from 'react';
import { Pet } from '@vetcare/shared';
import { ClientWithPets } from '../types/index';

export function usePetForm(onSuccess: (pet: Pet, isEdit: boolean) => void) {
  const [selectedTutor, setSelectedTutor] = useState<ClientWithPets | null>(null);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<'Cão' | 'Gato' | 'Ave' | 'Outro'>('Cão');
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<'Macho' | 'Fêmea'>('Macho');
  const [birthDate, setBirthDate] = useState('');
  const [weightKg, setWeightKg] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openForTutor = useCallback((tutor: ClientWithPets) => {
    setEditingPet(null);
    setSelectedTutor(tutor);
    setName('');
    setSpecies('Cão');
    setBreed('');
    setSex('Macho');
    setBirthDate('');
    setWeightKg('');
    setNotes('');
    setError(null);
  }, []);

  const openForEdit = useCallback((tutor: ClientWithPets, pet: Pet) => {
    setEditingPet(pet);
    setSelectedTutor(tutor);
    setName(pet.name || '');
    const normalizedSpecies =
      pet.species === 'Cão' || pet.species === 'Gato' || pet.species === 'Ave' || pet.species === 'Outro'
        ? pet.species
        : 'Outro';
    setSpecies(normalizedSpecies);
    setBreed(pet.breed || '');
    setSex(pet.sex === 'Fêmea' ? 'Fêmea' : 'Macho');
    setBirthDate(pet.birthDate ? pet.birthDate.split('T')[0] : '');
    setWeightKg(pet.weightKg !== undefined && pet.weightKg !== null ? String(pet.weightKg) : '');
    setNotes(pet.notes || '');
    setError(null);
  }, []);

  const close = useCallback(() => {
    setSelectedTutor(null);
    setEditingPet(null);
  }, []);

  const submit = useCallback(
    async (
      addPetFn: (
        clientId: string,
        data: {
          name: string;
          species: 'Cão' | 'Gato' | 'Ave' | 'Outro';
          breed?: string;
          sex?: 'Macho' | 'Fêmea';
          birthDate?: string;
          weightKg?: number;
          notes?: string;
        },
      ) => Promise<Pet>,
      editPetFn?: (
        clientId: string,
        petId: string,
        data: Partial<Omit<Pet, 'id' | 'clientId'>>,
      ) => Promise<Pet>,
    ) => {
      if (!selectedTutor) return;
      setSubmitting(true);
      setError(null);
      try {
        const payload = {
          name,
          species,
          breed,
          sex,
          birthDate: birthDate || undefined,
          weightKg: weightKg ? parseFloat(weightKg) : undefined,
          notes: notes || undefined,
        };

        if (editingPet && editPetFn) {
          const updated = await editPetFn(selectedTutor.id, editingPet.id, payload);
          onSuccess(updated, true);
        } else {
          const pet = await addPetFn(selectedTutor.id, payload);
          onSuccess(pet, false);
        }
        close();
      } catch (err: any) {
        setError(err.message || 'Erro ao salvar animal');
      } finally {
        setSubmitting(false);
      }
    },
    [selectedTutor, editingPet, name, species, breed, sex, birthDate, weightKg, notes, onSuccess, close],
  );

  return {
    selectedTutor,
    editingPet,
    openForTutor,
    openForEdit,
    close,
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
    submit,
  };
}
