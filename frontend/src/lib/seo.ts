import { publicSiteUrl, serializeJsonLd } from './public-clinics';

export { publicSiteUrl, serializeJsonLd };

export const SITE_NAME = 'VetCare';
export const SITE_TAGLINE = 'Gestão veterinária com inteligência, organização e cuidado.';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildOrganizationSchema() {
  return {
    '@type': 'Organization',
    '@id': `${publicSiteUrl('/') }#organization`,
    name: SITE_NAME,
    url: publicSiteUrl('/'),
    logo: publicSiteUrl('/favicon.png'),
    description:
      'Plataforma SaaS de gestão para clínicas veterinárias. Organização de agenda, tutores, pets, serviços, equipe clínica, auditoria e relatórios.',
    sameAs: [],
  };
}

export function buildWebSiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': `${publicSiteUrl('/') }#website`,
    url: publicSiteUrl('/'),
    name: SITE_NAME,
    inLanguage: 'pt-BR',
    description: SITE_TAGLINE,
    publisher: {
      '@id': `${publicSiteUrl('/') }#organization`,
    },
  };
}

export function buildSoftwareApplicationSchema() {
  return {
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Veterinary Management Software',
    operatingSystem: 'Web',
    inLanguage: 'pt-BR',
    url: publicSiteUrl('/'),
    description:
      'Sistema de gestão para clínicas veterinárias com agenda em Cards e Grade, cadastro de tutores e pets, catálogo de serviços clínicos, equipe de veterinários (CRMV), auditoria e relatórios XML/CSV.',
    publisher: {
      '@id': `${publicSiteUrl('/') }#organization`,
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: publicSiteUrl(item.path),
    })),
  };
}

export function buildArticleSchema(article: {
  title: string;
  description: string;
  slug: string;
  publishedAt: string;
  updatedAt: string;
  image: string;
  authorName: string;
}) {
  return {
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: publicSiteUrl(article.image),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    inLanguage: 'pt-BR',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': publicSiteUrl(`/blog/${article.slug}`),
    },
    author: {
      '@type': 'Organization',
      name: article.authorName,
      url: publicSiteUrl('/'),
    },
    publisher: {
      '@id': `${publicSiteUrl('/') }#organization`,
    },
  };
}
