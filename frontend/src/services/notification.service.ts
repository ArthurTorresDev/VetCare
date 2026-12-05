import { EmailNotification } from '@vetcare/shared';
import { API_URL } from '../config/constants';
import { apiFetch } from './auth.service';

export async function fetchNotifications(): Promise<EmailNotification[]> {
  const res = await apiFetch(`${API_URL}/notifications`);
  if (!res.ok) throw new Error('Falha ao carregar notificações');
  return res.json();
}
