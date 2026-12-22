import { useCallback, useState } from 'react';
import type { ClinicRoomResource } from '@vetcare/shared';
import * as clinicResourceService from '../services/clinic-resource.service';

export function useClinicResources(initialResources: ClinicRoomResource[] = []) {
  const [clinicResources, setClinicResources] = useState<ClinicRoomResource[]>(initialResources);
  const [loading, setLoading] = useState(false);

  const refreshClinicResources = useCallback(async () => {
    setLoading(true);
    try {
      setClinicResources(await clinicResourceService.fetchClinicResources());
    } finally {
      setLoading(false);
    }
  }, []);

  const addClinicResource = useCallback(
    async (data: Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>) => {
      const created = await clinicResourceService.createClinicResource(data);
      setClinicResources((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      );
      return created;
    },
    [],
  );

  const editClinicResource = useCallback(
    async (
      id: string,
      data: Partial<Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>>,
    ) => {
      const updated = await clinicResourceService.updateClinicResource(id, data);
      setClinicResources((current) =>
        current
          .map((item) => (item.id === id ? updated : item))
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      );
      return updated;
    },
    [],
  );

  const removeClinicResource = useCallback(async (id: string) => {
    await clinicResourceService.deleteClinicResource(id);
    setClinicResources((current) => current.filter((item) => item.id !== id));
  }, []);

  return {
    clinicResources,
    setClinicResources,
    loading,
    refreshClinicResources,
    addClinicResource,
    editClinicResource,
    removeClinicResource,
  };
}
