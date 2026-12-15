import type {
  ClinicFeedbackCategory,
  ClinicFeedbackItem,
  ClinicPlan,
  EarlyAccessFlags,
  ReminderSettings,
  SubscriptionSnapshot,
} from '@vetcare/shared';
import { API_URL } from '../config/constants';
import { apiFetch } from './auth.service';

async function parseError(res: Response, fallback: string): Promise<string> {
  const body = await res.json().catch(() => ({}));
  return body?.error || fallback;
}

export async function fetchSubscription(): Promise<SubscriptionSnapshot> {
  const res = await apiFetch(`${API_URL}/subscription`);
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao carregar assinatura da clínica.'));
  }
  return res.json();
}

export async function changeSubscriptionPlan(plan: ClinicPlan): Promise<SubscriptionSnapshot> {
  const res = await apiFetch(`${API_URL}/subscription/plan`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ plan }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao alterar plano.'));
  }
  return res.json();
}

export async function updateReminderSettings(
  settings: Partial<ReminderSettings>,
): Promise<ReminderSettings> {
  const res = await apiFetch(`${API_URL}/subscription/reminders`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao atualizar lembretes.'));
  }
  return res.json();
}

export async function toggleEarlyAccessFlag(
  flag: string,
  enabled: boolean,
): Promise<{ earlyAccessFlags: EarlyAccessFlags }> {
  const res = await apiFetch(`${API_URL}/subscription/early-access`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ flag, enabled }),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao atualizar recurso experimental.'));
  }
  return res.json();
}

export async function fetchPremiumFeedback(): Promise<ClinicFeedbackItem[]> {
  const res = await apiFetch(`${API_URL}/subscription/feedback`);
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao carregar sugestões.'));
  }
  return res.json();
}

export async function submitPremiumFeedback(input: {
  category: ClinicFeedbackCategory;
  title: string;
  message: string;
  rating?: number;
}): Promise<ClinicFeedbackItem> {
  const res = await apiFetch(`${API_URL}/subscription/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Falha ao enviar sugestão.'));
  }
  return res.json();
}

export async function downloadFilteredReport(
  format: 'xml' | 'csv' | 'xlsx',
  filters: {
    startDate?: string;
    endDate?: string;
    veterinarian?: string;
    serviceId?: string;
    status?: string;
    columns?: string[];
  },
): Promise<void> {
  const params = new URLSearchParams();
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  if (filters.veterinarian && filters.veterinarian !== 'TODOS') {
    params.set('veterinarian', filters.veterinarian);
  }
  if (filters.serviceId && filters.serviceId !== 'TODOS') {
    params.set('serviceId', filters.serviceId);
  }
  if (filters.status && filters.status !== 'TODOS') {
    params.set('status', filters.status);
  }
  if ((format === 'csv' || format === 'xlsx') && filters.columns && filters.columns.length > 0) {
    params.set('columns', filters.columns.join(','));
  }

  const query = params.toString();
  const url = `${API_URL}/appointments/export/${format}${query ? `?${query}` : ''}`;
  const res = await apiFetch(url);
  if (!res.ok) {
    throw new Error(await parseError(res, `Falha ao exportar relatório ${format.toUpperCase()}.`));
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `relatorio_agendamentos_vetcare.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
