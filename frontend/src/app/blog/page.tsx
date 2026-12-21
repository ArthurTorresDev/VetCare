import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarBlank, Clock } from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import { BLOG_POSTS } from '../../lib/blog-posts';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Blog & Conteúdos sobre Gestão Veterinária',
  description:
    'Guias práticos, checklists e boas práticas sobre agenda, organização clínica, indicadores e gestão para clínicas veterinárias.',
  alternates: { canonical: publicSiteUrl('/blog') },
  openGraph: {
    title: 'Blog VetCare | Gestão para clínicas veterinárias',
    description:
      'Conteúdo original orientado à produtividade e organização diária de clínicas veterinárias.',
    url: publicSiteUrl('/blog'),
    type: 'website',
  },
};

export default function BlogIndexPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]),
    ],
  };

  return (
    <div className="min-h-screen bg-surface-canvas text-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteHeader />

      <main id="main-content" className="py-[var(--vc-web-section-y-compact)]">
        <div className="vc-web-container">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-content-primary">Blog</li>
            </ol>
          </nav>

          <div className="max-w-3xl">
            <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold tracking-wider text-brand-text">
              Ideias para uma rotina melhor
            </span>
            <h1 className="vc-web-page-title mt-5">
              Aprenda a organizar melhor sua clínica.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-content-secondary sm:text-xl">
              Guias diretos sobre agenda, atendimento e gestão para transformar ideias em melhorias
              práticas no dia a dia da equipe.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {BLOG_POSTS.map((post) => (
              <article
                key={post.slug}
                className="vc-tactile flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition duration-200 hover:-translate-y-1 hover:border-brand-border hover:shadow-card-hover"
              >
                <Link href={`/blog/${post.slug}`} className="block overflow-hidden bg-surface-muted">
                  <Image
                    src={post.image}
                    alt={post.imageAlt}
                    width={960}
                    height={540}
                    className="aspect-[16/10] w-full object-cover object-top"
                    loading="lazy"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <span className="text-sm font-bold uppercase tracking-wider text-brand-text">
                    {post.category}
                  </span>
                  <h2 className="mt-3 font-display text-xl font-bold leading-snug text-content-strong sm:text-2xl">
                    <Link href={`/blog/${post.slug}`} className="hover:text-brand-text">
                      {post.title}
                    </Link>
                  </h2>
                  <p className="mt-3 flex-1 text-base leading-7 text-content-secondary">
                    {post.description}
                  </p>
                  <div className="mt-5 flex items-center gap-4 border-t border-line pt-4 text-sm text-content-muted">
                    <span className="inline-flex items-center gap-1">
                      <CalendarBlank size={16} />
                      {new Date(post.publishedAt).toLocaleDateString('pt-BR')}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={16} />
                      {post.readTime}
                    </span>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="vc-arrow-shift mt-4 inline-flex items-center gap-2 text-base font-bold text-brand-text hover:underline"
                  >
                    Ler artigo
                    <ArrowRight size={17} weight="bold" className="vc-arrow-icon" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
