import { AuditLogEntry } from '@vetcare/shared';
import { API_URL } from '../config/constants';
import { apiFetch } from './auth.service';

export async function fetchAuditLogs(): Promise<AuditLogEntry[]> {
  const res = await apiFetch(`${API_URL}/audit-logs`);
  if (!res.ok) throw new Error('Falha ao carregar logs de auditoria');
  return res.json();
}
