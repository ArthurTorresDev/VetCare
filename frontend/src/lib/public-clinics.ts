import type { PublicClinicCard, PublicClinicProfile } from '@vetcare/shared';

export type { PublicClinicCard };

const REVALIDATE_SECONDS = 300;

function apiOrigin(): string {
  const raw = process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  return raw.replace(/\/+$/, '').replace(/\/api$/, '');
}

export function publicSiteUrl(path = ''): string {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  return `${origin}${path.startsWith('/') || !path ? path : `/${path}`}`;
}

async function fetchPublicJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiOrigin()}/api${path}`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return null;
    return await response.json() as T;
  } catch {
    return null;
  }
}

export async function fetchPublicClinics(filters: { state?: string; city?: string } = {}): Promise<PublicClinicCard[]> {
  const query = new URLSearchParams();
  if (filters.state) query.set('state', filters.state);
  if (filters.city) query.set('city', filters.city);
  const encodedQuery = query.toString();
  const suffix = encodedQuery ? `?${encodedQuery}` : '';
  const result = await fetchPublicJson<{ clinics: PublicClinicCard[] }>(`/public/clinics${suffix}`);
  return result?.clinics || [];
}

export async function fetchSitemapClinics(): Promise<PublicClinicCard[]> {
  const result = await fetchPublicJson<{ clinics: PublicClinicCard[] }>('/public/clinics/sitemap');
  return result?.clinics || [];
}

export function fetchPublicClinic(state: string, city: string, slug: string) {
  return fetchPublicJson<PublicClinicProfile>(
    `/public/clinics/${encodeURIComponent(state)}/${encodeURIComponent(city)}/${encodeURIComponent(slug)}`,
  );
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

export function buildWhatsAppUrl(phone: string, clinicName: string): string | undefined {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return undefined;
  const international = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return `https://wa.me/${international}?text=${encodeURIComponent(`Olá! Gostaria de agendar um atendimento para meu pet na ${clinicName}.`)}`;
}

const CATEGORY_LABELS: Readonly<Record<string, string>> = {
  CONSULTA: 'Consulta',
  VACINA: 'Vacinação',
  CIRURGIA: 'Cirurgia',
  CHECKUP: 'Check-up',
  RETORNO: 'Retorno',
  EMERGENCIA: 'Emergência',
};

export function formatServiceCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category.toUpperCase()] || category;
}
