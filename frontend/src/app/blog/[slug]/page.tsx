import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CalendarBlank, Clock } from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../../components/website/SiteHeader';
import { SiteFooter } from '../../../components/website/SiteFooter';
import { BLOG_POSTS, getBlogPostBySlug } from '../../../lib/blog-posts';
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../../lib/seo';

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: publicSiteUrl(`/blog/${post.slug}`) },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.description,
      url: publicSiteUrl(`/blog/${post.slug}`),
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [{ url: publicSiteUrl(post.image), alt: post.imageAlt }],
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildArticleSchema(post),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` },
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
        <article className="vc-web-container max-w-3xl">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/blog" className="hover:text-brand-text">Blog</Link></li>
              <li aria-hidden="true">/</li>
              <li className="truncate font-semibold text-content-primary">{post.category}</li>
            </ol>
          </nav>

          <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
            {post.category}
          </span>

          <h1 className="vc-web-page-title mt-5">
            {post.title}
          </h1>

          <p className="mt-5 text-lg leading-8 text-content-secondary sm:text-xl">
            {post.description}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-line py-4 text-sm text-content-muted">
            <span className="font-semibold text-content-primary">{post.authorName}</span>
            <span className="inline-flex items-center gap-1">
              <CalendarBlank size={14} />
              Atualizado em {new Date(post.updatedAt).toLocaleDateString('pt-BR')}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={14} />
              {post.readTime}
            </span>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <Image
              src={post.image}
              alt={post.imageAlt}
              width={960}
              height={540}
              className="w-full h-auto"
              priority
            />
          </div>

          <div className="mt-12 space-y-10">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-2xl font-bold leading-tight text-content-strong sm:text-3xl">
                  {section.heading}
                </h2>
                <div className="mt-4 space-y-4 text-lg leading-8 text-content-secondary">
                  {section.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                {section.bullets && (
                  <ul className="mt-5 list-disc space-y-3 pl-6 text-lg leading-8 text-content-secondary">
                    {section.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Box E-E-A-T */}
          <aside className="mt-14 rounded-2xl border border-line bg-surface p-7 shadow-card">
            <p className="text-sm font-bold uppercase tracking-wider text-brand-text">Sobre o autor</p>
            <p className="mt-2 font-display text-lg font-bold text-content-strong">
              {post.authorName}
            </p>
            <p className="mt-1 text-base text-content-secondary">{post.authorRole}</p>
          </aside>

          {/* CTA de conversão */}
          <div className="mt-12 rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-8 text-white sm:p-10">
            <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
              Coloque essas boas práticas em operação com a VetCare
            </h2>
            <p className="mt-3 text-base leading-7 text-emerald-50/90 sm:text-lg">
              Conheça os módulos de agenda, tutores, pets, serviços, auditoria e relatórios.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/login?mode=cadastro"
                className="inline-flex h-14 items-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-[#0C643C] hover:bg-emerald-50"
              >
                Criar conta grátis
                <ArrowRight size={15} weight="bold" />
              </Link>
              <Link
                href="/funcionalidades"
                className="inline-flex h-14 items-center rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white hover:bg-white/20"
              >
                Ver funcionalidades
              </Link>
            </div>
          </div>

          <div className="mt-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand-text hover:underline"
            >
              <ArrowLeft size={15} weight="bold" />
              Voltar para todos os artigos
            </Link>
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
