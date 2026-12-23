import type { MetadataRoute } from 'next';
import { fetchSitemapClinics, publicSiteUrl } from '../lib/public-clinics';
import { BLOG_POSTS } from '../lib/blog-posts';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const clinics = await fetchSitemapClinics();
  const locations = new Map<string, { stateCode: string; citySlug: string }>();
  for (const clinic of clinics) {
    locations.set(`${clinic.stateCode.toLowerCase()}/${clinic.citySlug}`, {
      stateCode: clinic.stateCode.toLowerCase(),
      citySlug: clinic.citySlug,
    });
  }

  return [
    {
      url: publicSiteUrl('/'),
      changeFrequency: 'weekly' as const,
      priority: 1.0,
    },
    {
      url: publicSiteUrl('/plataforma'),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: publicSiteUrl('/funcionalidades'),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: publicSiteUrl('/planos'),
      changeFrequency: 'monthly' as const,
      priority: 0.9,
    },
    {
      url: publicSiteUrl('/duvidas'),
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    },
    {
      url: publicSiteUrl('/blog'),
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    },
    {
      url: publicSiteUrl('/privacidade'),
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: publicSiteUrl('/termos'),
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: publicSiteUrl('/cookies'),
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    },
    ...BLOG_POSTS.map((post) => ({
      url: publicSiteUrl(`/blog/${post.slug}`),
      lastModified: post.updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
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
