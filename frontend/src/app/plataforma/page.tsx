import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle,
  ClockCounterClockwise,
  Compass,
  DeviceMobile,
  Lightning,
  LockKey,
  Moon,
  ShieldCheck,
  SquaresFour,
} from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import { DepthStage, Reveal, RippleAction } from '../../components/website/MotionPrimitives';
import { ProductMockup } from '../../components/website/ProductMockup';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildSoftwareApplicationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Organize a rotina da sua clínica | Plataforma VetCare',
  description:
    'Reduza a confusão na agenda e reúna tutores, pets, equipe e atendimentos em um só lugar com a plataforma de gestão veterinária VetCare.',
  alternates: { canonical: publicSiteUrl('/plataforma') },
};

const PILLARS = [
  {
    icon: SquaresFour,
    title: 'Uma agenda que dá clareza',
    description:
      'Visualize os horários e o andamento dos atendimentos para a equipe saber o que vem a seguir e reduzir desencontros na rotina.',
  },
  {
    icon: Lightning,
    title: 'Informações no mesmo lugar',
    description:
      'Consulte agenda, tutores, pets, serviços e veterinários sem depender de anotações espalhadas ou procurar em várias ferramentas.',
  },
  {
    icon: ShieldCheck,
    title: 'Mais controle e segurança',
    description:
      'Cada pessoa usa seu próprio acesso, e ações importantes ficam registradas para ajudar a acompanhar a rotina da equipe.',
  },
  {
    icon: Moon,
    title: 'Mais previsibilidade',
    description:
      'Use filtros, indicadores e relatórios para entender a operação e planejar melhor os próximos passos da clínica.',
  },
  {
    icon: DeviceMobile,
    title: 'Acesso onde a rotina acontece',
    description:
      'Abra a plataforma pelo computador, tablet ou smartphone, sem instalar um aplicativo pesado.',
  },
  {
    icon: ClockCounterClockwise,
    title: 'Histórico para consultar',
    description:
      'Encontre informações de atendimentos concluídos e cancelados e acompanhe alterações importantes feitas pela equipe.',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Configure a rotina da clínica',
    description:
      'Cadastre serviços, duração e veterinários para deixar as opções de atendimento organizadas desde o início.',
  },
  {
    step: '02',
    title: 'Reúna tutores e pets',
    description:
      'Vincule cada pet ao tutor e encontre essas informações com mais facilidade quando for marcar um atendimento.',
  },
  {
    step: '03',
    title: 'Organize os agendamentos',
    description:
      'Consulte os horários em diferentes visualizações e acompanhe o andamento dos atendimentos ao longo do dia.',
  },
  {
    step: '04',
    title: 'Acompanhe a operação',
    description:
      'Consulte indicadores e, nos planos compatíveis, exporte relatórios para apoiar as decisões da clínica.',
  },
] as const;

export default function PlatformPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildSoftwareApplicationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Plataforma', path: '/plataforma' },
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
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line bg-gradient-to-br from-brand-subtle via-surface-canvas to-surface-canvas py-[var(--vc-web-section-y)]">
          <div className="vc-web-container">
            <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
                <li aria-hidden="true">/</li>
                <li className="font-semibold text-content-primary">Plataforma</li>
              </ol>
            </nav>

            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <span className="vc-pop-in inline-flex items-center gap-2 rounded-full border border-brand-border bg-surface/80 px-4 py-2 text-sm font-bold tracking-wide text-brand-text shadow-xs">
                  <Compass size={18} weight="duotone" />
                  Gestão mais leve para sua clínica
                </span>
                <h1 className="vc-web-page-title mt-6 max-w-[13ch]">
                  Agenda organizada.{' '}
                  <span className="text-brand-primary">Mais tempo para cuidar.</span>
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-8 text-content-secondary sm:text-xl sm:leading-9">
                  Horários desencontrados e informações espalhadas deixam a equipe sobrecarregada.
                  Reúna agenda, tutores, pets e equipe em um só lugar e conduza o dia com mais clareza.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <RippleAction
                    href="/planos"
                    useNextLink
                    className="inline-flex h-14 items-center gap-2 rounded-xl bg-brand-primary px-7 text-base font-bold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-brand-hover"
                  >
                    Ver planos e preços
                    <ArrowRight size={18} weight="bold" className="vc-arrow-icon" />
                  </RippleAction>
                  <RippleAction
                    href="/funcionalidades"
                    useNextLink
                    className="inline-flex h-14 items-center rounded-xl border border-line bg-surface px-7 text-base font-semibold text-content-primary hover:bg-surface-raised"
                  >
                    Veja como funciona
                  </RippleAction>
                </div>
                <p className="mt-4 text-sm font-medium text-content-muted">
                  Comece grátis. Sem cartão de crédito.
                </p>
              </div>

              <div className="lg:col-span-6">
                <DepthStage>
                  <ProductMockup />
                </DepthStage>
              </div>
            </div>

            <div className="mt-12 grid overflow-hidden rounded-3xl border border-brand-border bg-surface shadow-card sm:grid-cols-3">
              <div className="p-5 sm:p-6">
                <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-content-muted">O desafio</p>
                <p className="mt-2 font-display text-lg font-bold text-content-strong sm:text-xl">Agenda e dados espalhados</p>
              </div>
              <div className="border-y border-brand-border bg-brand-subtle p-5 sm:border-x sm:border-y-0 sm:p-6">
                <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-text">A solução</p>
                <p className="mt-2 font-display text-lg font-bold text-content-strong sm:text-xl">Gestão reunida em um só lugar</p>
              </div>
              <div className="p-5 sm:p-6">
                <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-content-muted">O resultado</p>
                <p className="mt-2 font-display text-lg font-bold text-content-strong sm:text-xl">Mais clareza para cuidar</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-sm font-extrabold uppercase tracking-wider text-brand-text">VetCare é a marca</p>
                <p className="mt-1.5 text-base leading-7 text-content-secondary">
                  Uma marca de tecnologia dedicada à gestão de clínicas veterinárias.
                </p>
              </div>
              <div className="sm:border-l sm:border-line sm:pl-6">
                <p className="text-sm font-extrabold uppercase tracking-wider text-brand-text">Plataforma VetCare é o produto</p>
                <p className="mt-1.5 text-base leading-7 text-content-secondary">
                  O sistema SaaS da clínica: um software online, acessado pela internet por assinatura.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pilares */}
        <section className="border-b border-line bg-surface py-[var(--vc-web-section-y)]">
          <div className="vc-web-container">
            <Reveal className="max-w-2xl">
              <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                O que muda na rotina
              </span>
              <h2 className="mt-4 max-w-3xl font-display text-3xl font-bold leading-tight tracking-tight text-content-strong sm:text-4xl lg:text-5xl">
                Mais organização para a equipe trabalhar com confiança.
              </h2>
            </Reveal>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.title} delay={(idx % 3) * 75}>
                    <article className="vc-tactile h-full rounded-2xl border border-line bg-surface-canvas p-7 transition duration-200 hover:-translate-y-1 hover:border-brand-border hover:bg-surface hover:shadow-card-hover sm:p-8">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
                        <Icon size={24} weight="duotone" />
                      </span>
                      <h3 className="mt-5 font-display text-xl font-bold leading-snug text-content-strong">
                        {pillar.title}
                      </h3>
                      <p className="mt-3 text-base leading-7 text-content-secondary">
                        {pillar.description}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Fluxo completo com imagem real */}
        <section className="border-b border-line bg-surface-canvas py-[var(--vc-web-section-y)]">
          <div className="vc-web-container grid items-center gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-card-hover">
                <div className="overflow-hidden rounded-2xl aspect-[4/3]">
                  <Image
                    src="/images/vetcare-veterinaria-golden.avif"
                    alt="Médica veterinária em uniforme verde abraçando um Golden Retriever"
                    width={800}
                    height={600}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-center gap-2 text-brand-text">
                  <LockKey size={19} weight="duotone" />
                  <span className="font-display text-sm font-bold text-content-strong">
                    Mais controle para sua equipe
                  </span>
                </div>
                <p className="mt-2 text-base leading-7 text-content-secondary">
                  Acessos individuais e histórico de ações ajudam a equipe a acompanhar informações e mudanças importantes.
                </p>
              </div>
            </Reveal>

            <div className="lg:col-span-7">
              <Reveal>
                <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                  Da rotina fragmentada a uma visão mais organizada
                </span>
                <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-content-strong sm:text-4xl lg:text-5xl">
                  Um fluxo simples para deixar a clínica em ordem.
                </h2>
              </Reveal>

              <div className="mt-8 space-y-4">
                {WORKFLOW_STEPS.map((item, idx) => (
                  <Reveal key={item.step} delay={idx * 70}>
                    <div className="flex gap-5 rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-subtle font-display text-base font-extrabold text-brand-text">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-content-strong sm:text-xl">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-base leading-7 text-content-secondary">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="py-[var(--vc-web-section-y-compact)] bg-surface">
          <div className="vc-web-container">
            <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-8 text-white sm:p-10 lg:flex-row lg:items-center">
              <div>
                <h2 className="max-w-2xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                  Dê o próximo passo para uma rotina mais organizada.
                </h2>
                <p className="mt-3 flex items-center gap-2 text-base text-emerald-100 sm:text-lg">
                  <CheckCircle size={18} weight="duotone" />
                  Comece no plano Free sem cartão de crédito.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <RippleAction
                  href="/login"
                  useNextLink
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#0C643C] hover:bg-emerald-50"
                >
                  Criar conta grátis
                  <ArrowRight size={15} weight="bold" className="vc-arrow-icon" />
                </RippleAction>
                <RippleAction
                  href="/#contato"
                  className="inline-flex h-12 items-center rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white hover:bg-white/20"
                >
                  Solicitar demonstração
                </RippleAction>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
