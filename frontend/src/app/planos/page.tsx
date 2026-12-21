import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle,
  Crown,
  Minus,
  ShieldCheck,
  Sparkle,
  Users,
} from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import { Reveal, RippleAction } from '../../components/website/MotionPrimitives';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildSoftwareApplicationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Planos e Preços do Sistema para Clínica Veterinária',
  description:
    'Compare os planos Free, Básico, Plus e Premium da VetCare. Comece grátis sem cartão e escale agenda, tutores, pets, relatórios XML/Excel/CSV e suporte conforme sua clínica cresce.',
  alternates: { canonical: publicSiteUrl('/planos') },
  openGraph: {
    title: 'Planos e Preços | VetCare',
    description:
      'Escolha o plano ideal para sua clínica veterinária. Valores transparentes a partir de R$ 0/mês.',
    url: publicSiteUrl('/planos'),
    type: 'website',
  },
};

const PLANS = [
  {
    id: 'FREE',
    name: 'Free',
    price: 'R$ 0',
    period: '/mês',
    badge: null,
    featured: false,
    idealFor: 'Veterinários autônomos e consultórios solo iniciando sem cartão.',
    limits: [
      'Até 30 tutores cadastrados',
      'Até 3 pets por tutor',
      'Até 60 agendamentos/mês',
      '1 veterinário',
    ],
    highlights: [
      'Calendário diário, semanal e mensal',
      'Confirmação e lembretes via WhatsApp sem taxa por mensagem',
      'Edição dos serviços pré-cadastrados',
      'Indicadores básicos da operação',
    ],
    cta: 'Começar grátis',
    href: '/login',
  },
  {
    id: 'BASIC',
    name: 'Básico',
    price: 'R$ 49,90',
    period: '/mês',
    badge: 'Crescimento',
    featured: false,
    idealFor: 'Consultórios em crescimento com até 3 profissionais e controle diário.',
    limits: [
      'Até 150 tutores cadastrados',
      'Até 5 pets por tutor',
      'Até 250 agendamentos/mês',
      'Até 3 veterinários',
    ],
    highlights: [
      'Tudo do plano Free com capacidade ampliada',
      'Criação, edição e exclusão de serviços personalizados',
      'Filtros avançados e cores por serviço',
      'Indicadores mensais e lembretes internos',
    ],
    cta: 'Escolher Básico',
    href: '/login',
  },
  {
    id: 'PLUS',
    name: 'Plus',
    price: 'R$ 99,90',
    period: '/mês',
    badge: 'Mais completo',
    featured: true,
    idealFor: 'Clínicas estruturadas que precisam de relatórios, auditoria e suporte via WhatsApp.',
    limits: [
      'Até 500 tutores cadastrados',
      'Até 10 pets por tutor',
      'Até 800 agendamentos/mês',
      'Até 8 veterinários',
    ],
    highlights: [
      'Tudo do plano Básico',
      'Exportação em XML, Excel (.xlsx) e CSV com taxa de faltas',
      'Histórico detalhado de alterações nos compromissos',
      'Lembretes configuráveis e resumo mensal completo',
      'Aba dedicada de suporte via WhatsApp',
    ],
    cta: 'Começar com o Plus',
    href: '/login',
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    price: 'R$ 179,90',
    period: '/mês',
    badge: 'Exclusivo',
    featured: false,
    idealFor: 'Escala ilimitada, atendimento prioritário e voz ativa na evolução do produto.',
    limits: [
      'Tutores ilimitados',
      'Até 20 pets por tutor',
      'Agendamentos ilimitados',
      'Até 50 veterinários',
    ],
    highlights: [
      'Tudo do plano Plus',
      'Acesso antecipado a novos recursos',
      'Atendimento prioritário no suporte',
      'Canal direto de sugestões e materiais exclusivos',
      'Selo Premium no painel da clínica',
    ],
    cta: 'Ir para o Premium',
    href: '/login',
  },
] as const;

type MatrixCell = string | boolean;

const COMPARISON_ROWS: Array<{
  label: string;
  free: MatrixCell;
  basic: MatrixCell;
  plus: MatrixCell;
  premium: MatrixCell;
}> = [
  { label: 'Tutores cadastrados', free: '30', basic: '150', plus: '500', premium: 'Ilimitado' },
  { label: 'Pets por tutor', free: '3', basic: '5', plus: '10', premium: '20' },
  { label: 'Agendamentos por mês', free: '60', basic: '250', plus: '800', premium: 'Ilimitado' },
  { label: 'Veterinários', free: '1', basic: '3', plus: '8', premium: '50' },
  { label: 'Calendário diário, semanal e mensal', free: true, basic: true, plus: true, premium: true },
  { label: 'Serviços personalizados (criar/editar/excluir)', free: false, basic: true, plus: true, premium: true },
  { label: 'Filtros avançados e cores por serviço', free: false, basic: true, plus: true, premium: true },
  { label: 'Indicadores mensais e lembretes internos', free: false, basic: true, plus: true, premium: true },
  { label: 'Exportação XML, Excel (.xlsx) e CSV', free: false, basic: false, plus: true, premium: true },
  { label: 'Auditoria detalhada de alterações', free: false, basic: false, plus: true, premium: true },
  { label: 'Suporte dedicado via WhatsApp', free: false, basic: false, plus: true, premium: true },
  { label: 'Acesso antecipado e atendimento prioritário', free: false, basic: false, plus: false, premium: true },
];

const SCENARIOS = [
  {
    icon: Sparkle,
    title: 'Estou começando ou atendo sozinho',
    recommendation: 'Plano Free ou Básico',
    description:
      'Comece no Free sem cartão para validar a rotina. Quando precisar cadastrar mais serviços personalizados e ampliar o limite de agendamentos, o Básico entrega controle completo por R$ 49,90/mês.',
  },
  {
    icon: Users,
    title: 'Minha clínica já tem recepção e equipe',
    recommendation: 'Plano Plus (Recomendado)',
    description:
      'Ideal para quem precisa acompanhar faltas, exportar relatórios em XML/Excel/CSV, consultar auditoria de alterações e contar com suporte via WhatsApp no dia a dia.',
  },
  {
    icon: Crown,
    title: 'Quero escala sem teto e prioridade',
    recommendation: 'Plano Premium',
    description:
      'Remove limites de tutores e agendamentos mensais, suporta até 50 veterinários e libera acesso antecipado a novidades com canal direto junto ao time VetCare.',
  },
] as const;

const BILLING_FAQS = [
  {
    question: 'Preciso cadastrar cartão de crédito para usar o plano Free?',
    answer:
      'Não. Você cria sua conta, valida seu e-mail e já pode organizar sua agenda com até 30 tutores e 60 agendamentos por mês gratuitamente.',
  },
  {
    question: 'O que acontece com meus dados se eu mudar de plano (downgrade)?',
    answer:
      'Seus dados são sempre preservados. Caso o uso atual ultrapasse o limite do novo plano, os registros existentes continuam acessíveis para consulta e apenas novos cadastros acima da cota ficam pausados até adequação ou novo upgrade.',
  },
  {
    question: 'Como funciona o pagamento dos planos pagos?',
    answer:
      'A assinatura é mensal em reais (BRL), com checkout integrado ao Mercado Pago diretamente na aba "Meu Plano" dentro do painel VetCare.',
  },
  {
    question: 'Posso evoluir de plano a qualquer momento?',
    answer:
      'Sim. Assim que sua clínica crescer em volume de atendimentos ou tamanho da equipe, basta selecionar o próximo plano dentro do painel para liberar limites e recursos adicionais imediatamente após a confirmação.',
  },
] as const;

function renderMatrixCell(value: MatrixCell, highlight = false) {
  if (typeof value === 'boolean') {
    return value ? (
      <span
        className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${
          highlight ? 'bg-brand-primary text-white' : 'bg-brand-subtle text-brand-text'
        }`}
        aria-label="Incluído"
      >
        <Check size={13} weight="bold" />
      </span>
    ) : (
      <span className="inline-flex text-content-disabled" aria-label="Não incluído">
        <Minus size={16} weight="bold" />
      </span>
    );
  }
  return (
    <span className={`text-sm font-semibold ${highlight ? 'text-brand-text' : 'text-content-strong'}`}>
      {value}
    </span>
  );
}

export default function PlansPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildSoftwareApplicationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Planos', path: '/planos' },
      ]),
      {
        '@type': 'FAQPage',
        mainEntity: BILLING_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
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
        <section className="border-b border-line bg-surface-canvas py-[var(--vc-web-section-y-compact)]">
          <div className="vc-web-container">
            <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
                <li aria-hidden="true">/</li>
                <li className="font-semibold text-content-primary">Planos</li>
              </ol>
            </nav>

            <div className="mx-auto max-w-4xl text-center">
              <span className="vc-pop-in inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                Um plano para cada momento da clínica
              </span>
              <h1 className="vc-web-page-title mt-6">
                Organize sua clínica. Cresça no seu ritmo.
              </h1>
              <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-content-secondary sm:text-xl">
                Comece sem custo e escolha a capacidade que combina com sua equipe. Compare limites
                e recursos com clareza; você pode mudar de plano conforme a clínica cresce.
              </p>
            </div>

            {/* Grid 4 planos */}
            <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
              {PLANS.map((plan, idx) => (
                <Reveal key={plan.id} delay={idx * 70}>
                  <article
                    className={`vc-tactile flex h-full flex-col rounded-3xl border p-7 transition duration-200 hover:-translate-y-1 sm:p-8 ${
                      plan.featured
                        ? 'relative border-brand bg-gradient-to-b from-[#0F7A49] to-[#0B5031] text-white shadow-lg xl:-my-2'
                        : 'border-line bg-surface text-content shadow-card hover:border-brand-border hover:shadow-card-hover'
                    }`}
                  >
                    {plan.badge && (
                      <span
                        className={`inline-flex self-start rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${
                          plan.featured
                            ? 'bg-white text-[#0C643C]'
                            : 'bg-brand-subtle text-brand-text border border-brand-border'
                        }`}
                      >
                        {plan.badge}
                      </span>
                    )}

                    <h2
                      className={`mt-4 font-display text-2xl font-bold ${
                        plan.featured ? 'text-white' : 'text-content-strong'
                      }`}
                    >
                      {plan.name}
                    </h2>

                    <div className="mt-3 flex items-baseline gap-1">
                      <span
                        className={`font-display text-4xl font-extrabold tracking-tight ${
                          plan.featured ? 'text-white' : 'text-content-strong'
                        }`}
                      >
                        {plan.price}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          plan.featured ? 'text-emerald-100' : 'text-content-muted'
                        }`}
                      >
                        {plan.period}
                      </span>
                    </div>

                    <p
                      className={`mt-4 text-base leading-7 ${
                        plan.featured ? 'text-emerald-50/90' : 'text-content-secondary'
                      }`}
                    >
                      {plan.idealFor}
                    </p>

                    <div
                      className={`mt-6 space-y-2 rounded-2xl p-4 text-sm leading-6 ${
                        plan.featured
                          ? 'bg-white/10 text-emerald-50'
                          : 'bg-surface-muted text-content-secondary border border-line'
                      }`}
                    >
                      {plan.limits.map((limit) => (
                        <p key={limit} className="font-semibold">
                          • {limit}
                        </p>
                      ))}
                    </div>

                    <ul className="mt-6 flex-1 space-y-3 text-base leading-6">
                      {plan.highlights.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              plan.featured
                                ? 'bg-white/20 text-white'
                                : 'bg-brand-subtle text-brand-text'
                            }`}
                          >
                            <Check size={14} weight="bold" />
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
                        useNextLink
                        className={`inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold ${
                          plan.featured
                            ? 'bg-white text-[#0C643C] hover:bg-emerald-50 shadow-sm'
                            : 'bg-brand-primary text-white hover:bg-brand-hover shadow-brand'
                        }`}
                      >
                        {plan.cta}
                        <ArrowRight size={15} weight="bold" className="vc-arrow-icon" aria-hidden="true" />
                      </RippleAction>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Guia didático: Qual plano escolher? */}
        <section className="border-b border-line bg-surface py-[var(--vc-web-section-y)]">
          <div className="vc-web-container">
            <Reveal className="max-w-2xl">
              <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                Guia rápido
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-content-strong sm:text-4xl lg:text-5xl">
                Qual plano faz mais sentido para a sua clínica hoje?
              </h2>
            </Reveal>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {SCENARIOS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delay={idx * 80}>
                    <div className="flex h-full flex-col rounded-2xl border border-line bg-surface-canvas p-7 shadow-card sm:p-8">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-subtle text-brand-text">
                        <Icon size={24} weight="duotone" />
                      </span>
                      <h3 className="mt-5 font-display text-xl font-bold text-content-strong">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                        {item.recommendation}
                      </p>
                      <p className="mt-4 text-base leading-7 text-content-secondary">
                        {item.description}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tabela comparativa */}
        <section className="border-b border-line bg-surface-canvas py-[var(--vc-web-section-y)]">
          <div className="vc-web-container">
            <Reveal className="mx-auto max-w-2xl text-center">
              <span className="inline-flex rounded-full bg-brand-subtle px-4 py-2 text-sm font-bold uppercase tracking-wider text-brand-text">
                Comparativo completo
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-content-strong sm:text-4xl lg:text-5xl">
                Todos os recursos lado a lado
              </h2>
            </Reveal>

            <div className="mt-10 overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-surface-muted">
                    <th className="px-5 py-4 font-display text-sm font-bold text-content-strong">
                      Recurso / Limite
                    </th>
                    <th className="px-4 py-4 text-center font-display text-sm font-bold text-content-strong">
                      Free
                    </th>
                    <th className="px-4 py-4 text-center font-display text-sm font-bold text-content-strong">
                      Básico
                    </th>
                    <th className="px-4 py-4 text-center font-display text-sm font-bold text-brand-text bg-brand-subtle/60">
                      Plus
                    </th>
                    <th className="px-4 py-4 text-center font-display text-sm font-bold text-content-strong">
                      Premium
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.label} className="hover:bg-surface-muted/60">
                      <td className="px-5 py-3.5 text-sm font-medium text-content-primary">
                        {row.label}
                      </td>
                      <td className="px-4 py-3.5 text-center">{renderMatrixCell(row.free)}</td>
                      <td className="px-4 py-3.5 text-center">{renderMatrixCell(row.basic)}</td>
                      <td className="px-4 py-3.5 text-center bg-brand-subtle/35">
                        {renderMatrixCell(row.plus, true)}
                      </td>
                      <td className="px-4 py-3.5 text-center">{renderMatrixCell(row.premium)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ + Garantia de preservação de dados */}
        <section className="py-[var(--vc-web-section-y)] bg-surface">
          <div className="vc-web-container grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <span className="inline-flex rounded-full bg-brand-subtle px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-text">
                Dúvidas sobre planos
              </span>
              <h2 className="mt-3 font-display text-[var(--vc-text-3xl)] font-bold tracking-tight text-content-strong">
                Perguntas frequentes sobre cobrança.
              </h2>
              <div className="mt-6 rounded-2xl border border-brand-border bg-brand-subtle p-5">
                <div className="flex items-center gap-2 text-brand-text">
                  <ShieldCheck size={20} weight="duotone" />
                  <span className="font-display text-sm font-bold text-content-strong">
                    Seus dados nunca são apagados
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-content-secondary">
                  Mesmo em caso de downgrade, tutores, pets e atendimentos existentes permanecem
                  preservados para consulta dentro da plataforma.
                </p>
              </div>
            </Reveal>

            <div className="space-y-3 lg:col-span-8">
              {BILLING_FAQS.map((faq, idx) => (
                <Reveal key={faq.question} delay={idx * 55}>
                  <details className="group rounded-2xl border border-line bg-surface-canvas p-5 shadow-card open:border-brand-border open:bg-surface">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-sm font-bold text-content-strong sm:text-base">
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

              <div className="pt-6">
                <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-7 text-white sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      Pronto para testar na sua clínica?
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-emerald-100">
                      <CheckCircle size={16} weight="duotone" />
                      Crie sua conta gratuita ou fale com nosso time.
                    </p>
                  </div>
                  <RippleAction
                    href="/login"
                    useNextLink
                    className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-[#0C643C] hover:bg-emerald-50"
                  >
                    Criar conta grátis
                    <ArrowRight size={15} weight="bold" className="vc-arrow-icon" />
                  </RippleAction>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
