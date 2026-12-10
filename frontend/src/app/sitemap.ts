import type { MetadataRoute } from 'next';
import { fetchSitemapClinics, publicSiteUrl } from '../lib/public-clinics';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const clinics = await fetchSitemapClinics();
  const locations = new Map<string, { stateCode: string; citySlug: string }>();
  for (const clinic of clinics) {
    locations.set(`${clinic.stateCode.toLowerCase()}/${clinic.citySlug}`, {
      stateCode: clinic.stateCode.toLowerCase(), citySlug: clinic.citySlug,
    });
  }

  return [
    ...[...locations.values()].map(({ stateCode, citySlug }) => ({
      url: publicSiteUrl(`/${stateCode}/${citySlug}`),
      changeFrequency: 'daily' as const,
      priority: 0.7,
    })),
    ...clinics.map((clinic) => ({
      url: publicSiteUrl(`/${clinic.stateCode.toLowerCase()}/${clinic.citySlug}/${clinic.slug}`),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];
}
