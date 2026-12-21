import type { MetadataRoute } from 'next';
import { publicSiteUrl } from '../lib/public-clinics';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/app', '/login', '/api/'],
    },
    sitemap: publicSiteUrl('/sitemap.xml'),
  };
}
