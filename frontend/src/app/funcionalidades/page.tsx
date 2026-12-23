import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  ChartLineUp,
  ClockCounterClockwise,
  Crown,
  SquaresFour,
  Stethoscope,
  UserList,
  Users,
} from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildSoftwareApplicationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Funcionalidades do Sistema para Clínica Veterinária',
  description:
    'Conheça os módulos reais da VetCare: agenda em Cards e Grade, tutores e pets, catálogo de serviços, equipe veterinária (CRMV), auditoria e relatórios XML/CSV.',
  alternates: { canonical: publicSiteUrl('/funcionalidades') },
};

const FEATURES = [
  {
    icon: SquaresFour,
    title: 'Agenda em Cards ou Grade semanal',
    description:
      'Visualize compromissos por dia, semana ou mês, identifique status rapidamente e reduza choques de horário.',
  },
  {
    icon: Users,
    title: 'Cadastro de Tutores & Pets',
    description:
      'Estrutura relacional que mantém cada pet vinculado ao seu tutor com histórico de consultas sempre acessível.',
  },
  {
    icon: Stethoscope,
    title: 'Catálogo de Serviços Clínicos',
    description:
      'Organize consultas, vacinações, cirurgias, retornos e checkups com duração estimada e valor de referência.',
  },
  {
    icon: UserList,
    title: 'Equipe de Veterinários (CRMV)',
    description:
      'Cadastre profissionais com contatos e registro no CRMV associados aos atendimentos da agenda.',
  },
  {
    icon: CalendarCheck,
    title: 'Consultas Realizadas e Canceladas',
    description:
      'Histórico separado para acompanhar a operação real da clínica e facilitar a conferência.',
  },
  {
    icon: ChartLineUp,
    title: 'Relatórios & Exportação XML/CSV',
    description:
      'Indicadores mensais e exportação filtrada sob demanda para planos compatíveis.',
  },
  {
    icon: ClockCounterClockwise,
    title: 'Histórico & Auditoria',
    description:
      'Rastreabilidade de alterações relevantes efetuadas no painel operacional.',
  },
  {
    icon: Crown,
    title: 'Gestão de Planos e Assinatura',
    description:
      'Acompanhe a capacidade da clínica e evolua entre planos conforme a necessidade.',
  },
] as const;

export default function FeaturesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildSoftwareApplicationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Funcionalidades', path: '/funcionalidades' },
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

      <main id="main-content">
        <div className="vc-web-container">
          <nav aria-label="Breadcrumb" className="mb-8 pt-[var(--vc-web-section-y-compact)] text-sm text-content-muted">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-content-primary">Funcionalidades</li>
            </ol>
          </nav>

          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold tracking-wider text-brand-text">
                Mais controle para a rotina da clínica
              </span>
              <h1 className="vc-web-page-title mt-5 max-w-[13ch]">
                Tudo em ordem para sua equipe cuidar melhor.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-content-secondary sm:text-xl">
                Menos tempo procurando informações. Mais clareza para organizar horários,
                acompanhar atendimentos e manter os dados da clínica reunidos.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/login?mode=cadastro"
                  className="vc-tactile inline-flex min-h-14 items-center gap-2 rounded-xl bg-brand-primary px-7 py-3 text-base font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  Criar conta grátis
                  <ArrowRight size={18} weight="bold" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="vc-tactile inline-flex min-h-14 items-center rounded-xl border border-line bg-surface px-7 py-3 text-base font-semibold text-content-primary transition hover:-translate-y-0.5 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Acessar o painel
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-card-hover">
                <div className="overflow-hidden rounded-2xl aspect-[4/3]">
                  <Image
                    src="/images/vetcare-equipe-atendimento.png"
                    alt="Equipe veterinária em uniformes verdes realizando atendimento de cão bulldog junto à tutora"
                    width={800}
                    height={600}
                    className="h-full w-full object-cover object-center"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-5 pb-[var(--vc-web-section-y)] sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="vc-tactile rounded-2xl border border-line bg-surface p-7 shadow-card transition hover:-translate-y-1 hover:border-brand-border hover:shadow-card-hover sm:p-8"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
                    <Icon size={24} weight="duotone" />
                  </span>
                  <h2 className="mt-5 font-display text-xl font-bold leading-snug text-content-strong">
                    {feat.title}
                  </h2>
                  <p className="mt-3 text-base leading-7 text-content-secondary">
                    {feat.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
