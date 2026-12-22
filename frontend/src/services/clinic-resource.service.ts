import type { ClinicRoomResource } from '@vetcare/shared';
import { API_URL } from '../config/constants';
import { apiFetch } from './auth.service';

async function readError(res: Response, fallback: string): Promise<Error> {
  const body = await res.json().catch(() => ({}));
  return new Error(body.error || fallback);
}

export async function fetchClinicResources(): Promise<ClinicRoomResource[]> {
  const res = await apiFetch(`${API_URL}/clinic-resources`);
  if (!res.ok) throw await readError(res, 'Falha ao buscar consultórios e recursos.');
  return res.json();
}

export async function createClinicResource(
  data: Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<ClinicRoomResource> {
  const res = await apiFetch(`${API_URL}/clinic-resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await readError(res, 'Erro ao cadastrar recurso ou sala.');
  return res.json();
}

export async function updateClinicResource(
  id: string,
  data: Partial<Omit<ClinicRoomResource, 'id' | 'createdAt' | 'updatedAt'>>,
): Promise<ClinicRoomResource> {
  const res = await apiFetch(`${API_URL}/clinic-resources/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw await readError(res, 'Erro ao atualizar recurso ou sala.');
  return res.json();
}

export async function deleteClinicResource(id: string): Promise<void> {
  const res = await apiFetch(`${API_URL}/clinic-resources/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw await readError(res, 'Erro ao excluir recurso ou sala.');
}
