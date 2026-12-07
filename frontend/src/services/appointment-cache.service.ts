import type { AppointmentDetailedView } from '@vetcare/shared';

const CACHE_PREFIX = 'vetcare.appointments.cache.v1.';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface AppointmentCache {
  userId: string;
  savedAt: number;
  appointments: AppointmentDetailedView[];
}

function getCacheKey(userId: string): string {
  return `${CACHE_PREFIX}${encodeURIComponent(userId)}`;
}

/** Retorna o último snapshot da agenda desta conta para pintar a tela sem esperar a API. */
export function readCachedAppointments(userId?: string): AppointmentDetailedView[] | null {
  if (!userId || typeof window === 'undefined') return null;

  try {
    const raw = window.sessionStorage.getItem(getCacheKey(userId));
    if (!raw) return null;

    const cache = JSON.parse(raw) as AppointmentCache;
    if (
      cache.userId !== userId ||
      !Number.isFinite(cache.savedAt) ||
      Date.now() - cache.savedAt > CACHE_TTL_MS ||
      !Array.isArray(cache.appointments)
    ) {
      window.sessionStorage.removeItem(getCacheKey(userId));
      return null;
    }

    return cache.appointments;
  } catch {
    return null;
  }
}

/** Salva dados sem imagens em sessionStorage, isolados por usuário e aba. */
export function writeCachedAppointments(
  userId: string | undefined,
  appointments: AppointmentDetailedView[],
): void {
  if (!userId || typeof window === 'undefined' || appointments.length > 5_000) return;

  try {
    const cache: AppointmentCache = { userId, savedAt: Date.now(), appointments };
    window.sessionStorage.setItem(getCacheKey(userId), JSON.stringify(cache));
  } catch {
    // Cache é uma otimização: quota e modo privado não devem afetar a agenda.
  }
}
