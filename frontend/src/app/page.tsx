import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarBlank,
  CalendarCheck,
  ChartLineUp,
  Check,
  CheckCircle,
  Clock,
  ClockCounterClockwise,
  Crown,
  Headset,
  Lightning,
  LockKey,
  ShieldCheck,
  Sparkle,
  SquaresFour,
  Stethoscope,
  UserList,
  Users,
} from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../components/website/SiteHeader';
import { ProductMockup } from '../components/website/ProductMockup';
import { DemoRequestForm } from '../components/website/DemoRequestForm';
import { SiteFooter } from '../components/website/SiteFooter';
import { DepthStage, Reveal, RippleAction } from '../components/website/MotionPrimitives';
import { BLOG_POSTS } from '../lib/blog-posts';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildSoftwareApplicationSchema,
  buildWebSiteSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../lib/seo';

export const metadata: Metadata = {
  title: 'VetCare | Sistema de gestão para clínicas veterinárias',
  description:
    'Organize sua operação, centralize agendamentos, tutores, pets, serviços e veterinários em um único sistema de gestão para clínicas veterinárias.',
  alternates: {
    canonical: publicSiteUrl('/'),
  },
  openGraph: {
    title: 'VetCare | A gestão da sua clínica veterinária em outro nível',
    description:
      'Software veterinário moderno para agenda, cadastro de tutores e pets, equipe clínica, auditoria e relatórios.',
    url: publicSiteUrl('/'),
    type: 'website',
    locale: 'pt_BR',
    siteName: 'VetCare',
  },
};

const HIGHLIGHTS = [
  {
    icon: Lightning,
    title: 'Interface feita para velocidade',
    description:
      'Painel compacto com sidebar retrátil de 60px/216px e atalhos claros para recepção e veterinários.',
  },
  {
    icon: ShieldCheck,
    title: 'Acesso seguro e auditável',
    description:
      'Autenticação com verificação de e-mail, controle de sessão e trilha de auditoria das operações.',
  },
  {
    icon: Sparkle,
    title: 'Light e Dark Mode nativos',
    description:
      'Design System consistente com alto contraste (WCAG 2.2 AA) para conforto em longas jornadas.',
  },
  {
    icon: Headset,
    title: 'Evolução por planos',
    description:
      'Comece enxuto e habilite relatórios XML/CSV e suporte prioritário conforme a clínica cresce.',
  },
] as const;

const PLANS = [
  {
    name: 'Free',
    price: 'R$ 0',
    period: '/mês',
    tagline: 'Para veterinários autônomos iniciarem sem cartão',
    featured: false,
    badge: null,
    cta: 'Criar conta gratuita',
    href: '/login',
    features: [
      'Até 30 tutores e 60 agendamentos/mês',
      '1 veterinário e até 3 pets por tutor',
      'Agenda diária, semanal e mensal',
      'Confirmação e lembretes via WhatsApp',
    ],
  },
  {
    name: 'Básico',
    price: 'R$ 49,90',
    period: '/mês',
    tagline: 'Para consultórios em crescimento diário',
    featured: false,
    badge: 'Crescimento',
    cta: 'Escolher Básico',
    href: '/login',
    features: [
      'Até 150 tutores e 250 agendamentos/mês',
      'Até 3 veterinários e 5 pets por tutor',
      'Serviços personalizados completos',
      'Filtros avançados e indicadores mensais',
    ],
  },
  {
    name: 'Plus',
    price: 'R$ 99,90',
    period: '/mês',
    tagline: 'Gestão completa para clínicas estruturadas',
    featured: true,
    badge: 'Recomendado',
    cta: 'Solicitar demonstração',
    href: '/#contato',
    features: [
      'Até 500 tutores e 800 agendamentos/mês',
      'Até 8 veterinários e 10 pets por tutor',
      'Relatórios XML, Excel (.xlsx) e CSV',
      'Auditoria detalhada e suporte WhatsApp',
    ],
  },
  {
    name: 'Premium',
    price: 'R$ 179,90',
    period: '/mês',
    tagline: 'Escala ilimitada e prioridade no suporte',
    featured: false,
    badge: 'Exclusivo',
    cta: 'Falar com especialista',
    href: '/#contato',
    features: [
      'Tutores e agendamentos ilimitados',
      'Até 50 veterinários e 20 pets por tutor',
      'Acesso antecipado a novos recursos',
      'Atendimento prioritário e selo Premium',
    ],
  },
] as const;

const MODULES = [
  {
    icon: SquaresFour,
    title: 'Agenda inteligente',
    description:
      'Alterne entre Cards ou Grade semanal, filtre por período e acompanhe cada status em tempo real.',
  },
  {
    icon: Users,
    title: 'Tutores e pets',
    description:
      'Vínculo estruturado entre tutores e seus pets, reduzindo erros e agilizando o atendimento.',
  },
  {
    icon: Stethoscope,
    title: 'Catálogo de serviços',
    description:
      'Padronize consultas, vacinas, cirurgias e retornos com duração estimada e valor de referência.',
  },
  {
    icon: UserList,
    title: 'Equipe veterinária',
    description:
      'Gerencie profissionais com contatos e registro CRMV associados aos atendimentos.',
  },
  {
    icon: CalendarCheck,
    title: 'Realizadas e canceladas',
    description:
      'Separe atendimentos concluídos e cancelados para manter o histórico sempre organizado.',
  },
  {
    icon: ChartLineUp,
    title: 'Relatórios XML e CSV',
    description:
      'Indicadores mensais e exportação filtrada sob demanda nos planos compatíveis.',
  },
  {
    icon: ClockCounterClockwise,
    title: 'Auditoria de operações',
    description:
      'Rastreabilidade de alterações e ações relevantes realizadas dentro do painel.',
  },
  {
    icon: Crown,
    title: 'Planos e assinatura',
    description:
      'Acompanhe a capacidade da clínica e gerencie sua assinatura diretamente pela plataforma.',
  },
] as const;

const STEPS = [
  {
    number: '01',
    title: 'Configure sua clínica',
    description:
      'Cadastre os serviços oferecidos, durações padrão e os médicos veterinários da sua unidade.',
  },
  {
    number: '02',
    title: 'Organize tutores e horários',
    description:
      'Vincule tutores e pets e agende atendimentos na visão visual em Cards ou Grade semanal.',
  },
  {
    number: '03',
    title: 'Acompanhe resultados',
    description:
      'Consulte atendimentos concluídos, cancelamentos, auditoria e exporte relatórios XML/CSV.',
  },
] as const;

const FAQS = [
  {
    question: 'A VetCare é uma clínica veterinária ou um software?',
    answer:
      'VetCare é a marca de tecnologia. A Plataforma VetCare é o sistema SaaS de gestão para clínicas veterinárias: um software online para organizar agenda, cadastros, equipe e indicadores, acessado pela internet por assinatura.',
  },
  {
    question: 'Quais funcionalidades já estão disponíveis hoje?',
    answer:
      'Agenda (Cards e Grade semanal), cadastro de tutores e pets, catálogo de serviços clínicos, equipe de veterinários, histórico de realizadas e canceladas, auditoria de atividades, relatórios XML/CSV (conforme plano), modo claro/escuro e gestão de assinatura.',
  },
  {
    question: 'Posso alternar entre modo claro e escuro?',
    answer:
      'Sim. Tanto o website institucional quanto o painel operacional compartilham o mesmo Design System VetCare com Light Mode e Dark Mode nativos e contraste WCAG 2.2 AA.',
  },
  {
    question: 'Os planos e valores já estão disponíveis no sistema?',
    answer:
      'Os planos Free, Básico, Plus e Premium estão estruturados na plataforma. Você pode consultar disponibilidade e condições atualizadas diretamente na aba "Meu Plano" ou solicitar uma demonstração.',
  },
  {
    question: 'Como funciona a segurança dos dados da minha clínica?',
    answer:
      'O acesso é protegido por autenticação com verificação de e-mail e controle de sessão, além de trilha de auditoria para acompanhar alterações no painel.',
  },
] as const;

export default function InstitutionalHomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildSoftwareApplicationSchema(),
      buildBreadcrumbSchema([{ name: 'Início', path: '/' }]),
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
  };

  return (
    <div id="home" className="min-h-screen bg-surface-canvas text-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <SiteHeader />

      <main id="main-content">
        {/* 1. HERO (Nova hero__v6 + Exagero + Profundidade + Movimento em Curva) */}
        <section className="relative overflow-hidden border-b border-line bg-surface-canvas py-[var(--vc-web-section-y-compact)] lg:py-[var(--vc-web-section-y)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 right-0 h-[440px] w-[440px] rounded-full bg-brand-100/60 blur-3xl dark:bg-brand-900/25"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 h-[340px] w-[340px] rounded-full bg-brand-50/90 blur-3xl dark:bg-brand-900/15"
          />

          <div className="vc-web-container relative z-10 grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <span className="vc-pop-in inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-subtle px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-text">
                <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                VetCare · Gestão Veterinária
              </span>

              <h1 className="vc-web-page-title mt-6 max-w-[13ch]">
                Agenda organizada.{' '}
                <span className="text-brand-primary">Mais tempo para cuidar.</span>
              </h1>

              <p className="mt-6 max-w-xl text-lg leading-8 text-content-secondary sm:text-xl sm:leading-9">
                Cansado de horários desencontrados e informações espalhadas? Reúna agenda,
                tutores, pets e equipe em um só lugar e conduza o dia com mais clareza.
              </p>

              <p className="mt-4 text-base leading-7 text-content-secondary">
                <strong className="font-bold text-content-strong">VetCare</strong> é a marca.
                {' '}A <strong className="font-bold text-content-strong">Plataforma VetCare</strong> é o sistema online de gestão da sua clínica.
              </p>

              {/* Ações principais com área de toque ampla */}
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <RippleAction
                  href="#contato"
                  className="inline-flex h-14 min-w-[240px] items-center justify-center gap-2 rounded-xl bg-brand-primary px-7 text-base font-bold text-white shadow-brand hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
                >
                  Solicitar demonstração
                  <ArrowRight size={16} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
                </RippleAction>
                <RippleAction
                  href="#sobre"
                  className="inline-flex h-14 items-center justify-center rounded-xl border border-line bg-surface px-7 text-base font-semibold text-content-primary shadow-xs hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Conhecer a plataforma
                </RippleAction>
              </div>

              <div className="mt-9 border-t border-line pt-6">
                <p className="text-sm font-semibold uppercase tracking-wider text-content-muted">
                  Recursos já disponíveis no painel
                </p>
                <ul className="mt-3 grid gap-3 text-base text-content-secondary sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                    Agenda em Cards ou Grade
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                    Tutores, pets e CRMV
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                    Light e Dark Mode nativos
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                    Auditoria e relatórios XML/CSV
                  </li>
                </ul>
              </div>
            </div>

            {/* Profundidade + Movimento em Curva */}
            <div className="relative lg:col-span-6">
              <div
                aria-hidden="true"
                className="vc-float-arc-a pointer-events-none absolute -top-5 -left-4 z-20 hidden rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-card-hover sm:flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                  <CalendarCheck size={17} weight="duotone" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-content-strong">Agenda organizada</p>
                  <p className="text-[10px] text-content-muted">Visão Cards &amp; Grade</p>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="vc-float-arc-b pointer-events-none absolute -bottom-4 -right-3 z-20 hidden rounded-2xl border border-brand-border bg-surface px-3.5 py-2.5 shadow-card-hover sm:flex items-center gap-2.5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                  <ShieldCheck size={17} weight="duotone" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-content-strong">Auditoria ativa</p>
                  <p className="text-[10px] text-content-muted">Rastreabilidade total</p>
                </div>
              </div>

              <DepthStage>
                <ProductMockup />
              </DepthStage>
            </div>
          </div>
        </section>

        {/* 2. SOBRE / PLATAFORMA (Nova about__v4 — composição assimétrica) */}
        <section id="sobre" className="py-[var(--vc-web-section-y)] bg-surface border-b border-line">
          <div className="vc-web-container grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-6">
              <div className="space-y-4">
                <div className="overflow-hidden rounded-3xl border border-line bg-surface p-2 shadow-card-hover">
                  <div className="overflow-hidden rounded-2xl aspect-[4/3]">
                    <Image
                      src="/images/vetcare-veterinaria-golden.avif"
                      alt="Médica veterinária sorridente em uniforme verde abraçando um cão Golden Retriever"
                      width={800}
                      height={600}
                      className="h-full w-full object-cover object-top"
                      loading="lazy"
                    />
                  </div>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-7 text-white shadow-card sm:p-8">
                  <p className="text-sm font-bold uppercase tracking-widest text-emerald-100">
                    Nossa proposta
                  </p>
                  <p className="mt-2 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
                    &ldquo;Gestão veterinária com inteligência, organização e cuidado.&rdquo;
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={110} className="lg:col-span-6">
              <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                Sobre a plataforma
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-content-strong sm:text-4xl lg:text-5xl">
                Substitua planilhas dispersas por um fluxo clínico claro e centralizado.
              </h2>
              <p className="mt-5 text-lg leading-8 text-content-secondary">
                Reunimos em uma única interface compacta o agendamento, o histórico de tutores e
                pets, o catálogo de serviços e os registros da equipe veterinária — com navegação
                rápida e foco na produtividade diária.
              </p>

              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  'Filtros por hoje, semana e mês',
                  'Vínculo direto entre tutor e pet',
                  'Duração e valor padrão por serviço',
                  'Histórico de realizadas e canceladas',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm font-medium text-content-primary">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-text">
                      <Check size={13} weight="bold" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* 3. DIFERENCIAIS (Nova features__v2 — card em destaque suave) */}
        <section id="diferenciais" className="py-[var(--vc-web-section-y)] bg-surface-canvas border-b border-line">
          <div className="vc-web-container">
            <Reveal>
              <div className="rounded-3xl border border-brand-border/70 bg-brand-subtle p-7 sm:p-10 lg:p-12">
                <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-5">
                    <span className="inline-flex rounded-full border border-brand-border bg-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                      Por que escolher a VetCare
                    </span>
                    <h2 className="mt-4 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                      Menos atrito na rotina, mais cuidado no atendimento.
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-content-secondary sm:text-base">
                      Cada detalhe da interface foi desenhado para reduzir carga cognitiva e
                      acelerar as tarefas mais frequentes da clínica.
                    </p>
                    <div className="mt-7">
                      <RippleAction
                        href="#contato"
                        className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-brand hover:bg-brand-hover"
                      >
                        Agendar demonstração
                        <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
                      </RippleAction>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                    {HIGHLIGHTS.map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <Reveal key={item.title} delay={idx * 75}>
                          <div className="vc-tactile h-full rounded-2xl border border-line bg-surface p-5 shadow-card hover:border-brand-border hover:shadow-card-hover">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                              <Icon size={20} weight="duotone" aria-hidden="true" />
                            </span>
                            <h3 className="mt-4 font-display text-base font-bold text-content-strong">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-sm leading-relaxed text-content-secondary">
                              {item.description}
                            </p>
                          </div>
                        </Reveal>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 4. PLANOS (Nova pricing__v2 + Destaque do Diferente / Von Restorff) */}
        <section id="planos" className="py-[var(--vc-web-section-y)] bg-surface border-b border-line">
          <div className="vc-web-container">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Planos
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Um plano para cada momento da sua clínica.
              </h2>
              <p className="mt-3 text-sm text-content-secondary sm:text-base">
                Estrutura compatível com os planos disponíveis no painel VetCare. Consulte valores
                e cobrança atualizados diretamente na área de assinatura.
              </p>
            </Reveal>

            <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
              {PLANS.map((plan, idx) => (
                <Reveal key={plan.name} delay={idx * 75}>
                  <div
                    className={`vc-tactile flex h-full flex-col rounded-3xl border p-6 sm:p-7 ${
                      plan.featured
                        ? 'relative border-brand bg-gradient-to-b from-[#0F7A49] to-[#0B5031] text-white shadow-lg xl:-my-2.5'
                        : 'border-line bg-surface-canvas text-content shadow-card hover:border-brand-border hover:bg-surface'
                    }`}
                  >
                    {plan.badge && (
                      <span
                        className={`inline-flex self-start rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider mb-3 ${
                          plan.featured
                            ? 'bg-white text-[#0C643C]'
                            : 'bg-brand-subtle text-brand-text border border-brand-border'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}

                    <div>
                      <h3
                        className={`font-display text-xl font-bold ${
                          plan.featured ? 'text-white' : 'text-content-strong'
                        }`}
                      >
                        {plan.name}
                      </h3>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span
                          className={`font-display text-2xl font-extrabold tracking-tight ${
                            plan.featured ? 'text-white' : 'text-content-strong'
                          }`}
                        >
                          {plan.price}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            plan.featured ? 'text-emerald-100' : 'text-content-muted'
                          }`}
                        >
                          {plan.period}
                        </span>
                      </div>
                      <p
                        className={`mt-2 text-sm ${
                          plan.featured ? 'text-emerald-100' : 'text-content-secondary'
                        }`}
                      >
                        {plan.tagline}
                      </p>
                    </div>

                    <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                              plan.featured
                                ? 'bg-white/20 text-white'
                                : 'bg-brand-subtle text-brand-text'
                            }`}
                          >
                            <Check size={12} weight="bold" />
                          </span>
                          <span className={plan.featured ? 'text-emerald-50' : 'text-content-secondary'}>
                            {feat}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-7">
                      <RippleAction
                        href={plan.href}
                        useNextLink={plan.href.startsWith('/')}
                        className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold ${
                          plan.featured
                            ? 'bg-white text-[#0C643C] hover:bg-emerald-50 shadow-sm'
                            : 'border border-line bg-surface text-content-strong hover:border-brand-border hover:bg-brand-subtle hover:text-brand-text'
                        }`}
                      >
                        {plan.cta}
                        <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
                      </RippleAction>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/planos"
                className="vc-arrow-shift inline-flex items-center gap-2 text-sm font-semibold text-brand-text hover:underline"
              >
                Comparar todos os detalhes, limites e FAQ dos planos
                <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 5. COMO FUNCIONA (Nova howitworks__v1 com linhas curvas) */}
        <section id="como-funciona" className="py-[var(--vc-web-section-y)] bg-surface-canvas border-b border-line">
          <div className="vc-web-container">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Como funciona
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Três passos para colocar a casa em ordem.
              </h2>
            </Reveal>

            <div className="relative mt-12 grid gap-8 md:grid-cols-3">
              {/* Conector curvo visual no desktop (Movimento em Curva) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-7 left-[18%] right-[18%] hidden border-t-2 border-dashed border-brand-border md:block"
              />
              {STEPS.map((step, idx) => (
                <Reveal key={step.number} delay={idx * 100} className="relative text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-brand-border bg-surface font-display text-lg font-extrabold text-brand-text shadow-card">
                    {step.number}
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-content-strong">
                    {step.title}
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-content-secondary">
                    {step.description}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 6. MÓDULOS / FUNCIONALIDADES REAIS (Nova services__v3) */}
        <section id="funcionalidades" className="py-[var(--vc-web-section-y)] bg-surface border-b border-line">
          <div className="vc-web-container">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Módulos disponíveis
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Tudo o que já funciona no painel VetCare.
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MODULES.map((mod, idx) => {
                const Icon = mod.icon;
                return (
                  <Reveal key={mod.title} delay={(idx % 4) * 65}>
                    <article className="vc-tactile flex h-full flex-col rounded-2xl border border-line bg-surface-canvas p-5 hover:border-brand-border hover:bg-surface hover:shadow-card-hover">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                        <Icon size={20} weight="duotone" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 font-display text-base font-bold text-content-strong">
                        {mod.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-content-secondary">
                        {mod.description}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
            <div className="mt-10 text-center">
              <Link
                href="/funcionalidades"
                className="vc-arrow-shift inline-flex items-center gap-2 text-sm font-semibold text-brand-text hover:underline"
              >
                Explorar todas as funcionalidades em detalhe
                <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 6.5 CONTEÚDOS & BLOG (SEO Semântico / Helpful Content / E-E-A-T) */}
        <section id="conteudos" className="py-[var(--vc-web-section-y)] bg-surface border-b border-line">
          <div className="vc-web-container">
            <Reveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                  Blog VetCare
                </span>
                <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                  Conteúdos práticos para elevar a gestão da sua clínica.
                </h2>
              </div>
              <Link
                href="/blog"
                className="vc-arrow-shift inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-text hover:underline"
              >
                Ver todos os artigos
                <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
              </Link>
            </Reveal>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {BLOG_POSTS.map((post, idx) => (
                <Reveal key={post.slug} delay={idx * 80}>
                  <article className="vc-tactile flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface-canvas shadow-card hover:border-brand-border hover:bg-surface hover:shadow-card-hover">
                    <Link href={`/blog/${post.slug}`} className="block overflow-hidden">
                      <Image
                        src={post.image}
                        alt={post.imageAlt}
                        width={960}
                        height={540}
                        className="aspect-[16/10] w-full object-cover object-top"
                        loading="lazy"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col p-5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text">
                        {post.category}
                      </span>
                      <h3 className="mt-2 font-display text-base font-bold leading-snug text-content-strong">
                        <Link href={`/blog/${post.slug}`} className="hover:text-brand-text">
                          {post.title}
                        </Link>
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-content-secondary">
                        {post.description}
                      </p>
                      <div className="mt-4 flex items-center gap-3 border-t border-line pt-3 text-[11px] text-content-muted">
                        <span className="inline-flex items-center gap-1">
                          <CalendarBlank size={13} />
                          {new Date(post.publishedAt).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} />
                          {post.readTime}
                        </span>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ + SEGURANÇA (Nova faq__v2) */}
        <section id="duvidas" className="py-[var(--vc-web-section-y)] bg-surface-canvas border-b border-line">
          <div className="vc-web-container grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Perguntas frequentes
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Tire suas dúvidas sobre a VetCare.
              </h2>
              <div
                id="seguranca"
                className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-card"
              >
                <div className="flex items-center gap-2.5 text-brand-text">
                  <LockKey size={20} weight="duotone" />
                  <span className="font-display text-sm font-bold text-content-strong">
                    Segurança em primeiro lugar
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-content-secondary">
                  Sessões autenticadas, verificação de e-mail e histórico de auditoria para manter
                  o controle da sua clínica.
                </p>
              </div>
            </Reveal>

            <div className="space-y-3 lg:col-span-8">
              {FAQS.map((faq, idx) => (
                <Reveal key={faq.question} delay={idx * 55}>
                  <details className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition-colors open:border-brand-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold text-content-strong sm:text-base focus-visible:outline-none">
                      <span>{faq.question}</span>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-content-secondary transition-transform duration-200 group-open:rotate-45 group-open:bg-brand-subtle group-open:text-brand-text"
                      >
                        +
                      </span>
                    </summary>
                    <p className="vc-faq-body mt-3 text-sm leading-relaxed text-content-secondary">
                      {faq.answer}
                    </p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 8. PICO E FIM — Conversão final (Nova contact__v2) */}
        <section id="contato" className="py-[var(--vc-web-section-y)] bg-surface">
          <div className="vc-web-container grid items-start gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Solicitar demonstração
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Pronto para simplificar a gestão da sua clínica?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-content-secondary">
                Preencha o formulário ao lado para organizarmos sua apresentação ou acesse
                diretamente o painel da VetCare.
              </p>

              <div className="mt-7 space-y-3 rounded-2xl border border-line bg-surface-canvas p-5 text-sm text-content-secondary">
                <div className="flex items-center gap-2.5">
                  <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                  Sem compromisso inicial
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                  Acesso web responsivo (desktop e mobile)
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle size={18} weight="duotone" className="shrink-0 text-brand-text" />
                  Design claro e escuro integrado
                </div>
              </div>

              <div className="mt-6">
                <RippleAction
                  href="/login"
                  useNextLink
                  className="inline-flex h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-brand-text hover:underline"
                >
                  Já tenho conta — entrar no painel
                  <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
                </RippleAction>
              </div>
            </Reveal>

            <Reveal delay={110} className="lg:col-span-7">
              <DemoRequestForm />
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
