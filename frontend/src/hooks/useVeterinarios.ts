import { useCallback, useState } from 'react';
import { Veterinario } from '@vetcare/shared';
import * as clinicalOpsService from '../services/clinical-ops.service';

export function useVeterinarios(initialVeterinarios: Veterinario[] = []) {
  const [veterinarios, setVeterinarios] = useState(initialVeterinarios);
  const [loading, setLoading] = useState(false);

  const refreshVeterinarios = useCallback(async () => {
    setLoading(true);
    try {
      setVeterinarios(await clinicalOpsService.fetchVeterinarios());
    } finally {
      setLoading(false);
    }
  }, []);

  const addVeterinario = useCallback(async (data: Omit<Veterinario, 'id' | 'criadoEm'>) => {
    const created = await clinicalOpsService.createVeterinario(data);
    setVeterinarios((current) =>
      [...current, created].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    );
    return created;
  }, []);

  const editVeterinario = useCallback(
    async (id: string, data: Partial<Omit<Veterinario, 'id' | 'criadoEm'>>) => {
      const updated = await clinicalOpsService.updateVeterinario(id, data);
      setVeterinarios((current) =>
        current
          .map((veterinario) => (veterinario.id === id ? updated : veterinario))
          .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
      );
      return updated;
    },
    [],
  );

  const removeVeterinario = useCallback(async (id: string) => {
    await clinicalOpsService.deleteVeterinario(id);
    setVeterinarios((current) => current.filter((veterinario) => veterinario.id !== id));
  }, []);

  return {
    veterinarios,
    setVeterinarios,
    loading,
    refreshVeterinarios,
    addVeterinario,
    editVeterinario,
    removeVeterinario,
  };
}
