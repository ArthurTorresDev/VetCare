import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  LockKey,
  Question,
  SquaresFour,
} from '@phosphor-icons/react/dist/ssr';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import { Reveal, RippleAction } from '../../components/website/MotionPrimitives';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Central de Dúvidas e Perguntas Frequentes',
  description:
    'Respostas claras sobre a plataforma VetCare, funcionalidades disponíveis, planos Free/Básico/Plus/Premium, cobrança via Mercado Pago e segurança dos dados.',
  alternates: { canonical: publicSiteUrl('/duvidas') },
};

const FAQ_CATEGORIES = [
  {
    id: 'geral',
    icon: SquaresFour,
    title: 'Sobre a plataforma',
    items: [
      {
        q: 'A VetCare é uma clínica veterinária ou um software?',
        a: 'VetCare é a marca de tecnologia. A Plataforma VetCare é o sistema SaaS de gestão para clínicas veterinárias: um software online para organizar agenda, cadastros, equipe e indicadores, acessado pela internet por assinatura.',
      },
      {
        q: 'Quais módulos já estão disponíveis no sistema?',
        a: 'Agenda em Cards e Grade semanal, cadastro de tutores e pets, catálogo de serviços clínicos, equipe de veterinários com CRMV, histórico de realizadas e canceladas, relatórios XML/Excel/CSV (conforme plano), auditoria de atividades, suporte WhatsApp e gestão de assinatura.',
      },
      {
        q: 'Funciona no celular e tem modo escuro?',
        a: 'Sim. A interface é responsiva para desktop, tablet e smartphone, e conta com Light Mode e Dark Mode nativos seguindo contraste WCAG 2.2 AA.',
      },
    ],
  },
  {
    id: 'planos',
    icon: CreditCard,
    title: 'Planos, limites e cobrança',
    items: [
      {
        q: 'Quais são os planos disponíveis hoje?',
        a: 'Free (R$ 0/mês), Básico (R$ 49,90/mês), Plus (R$ 99,90/mês) e Premium (R$ 179,90/mês). Você pode comparar limites e recursos completos na página /planos.',
      },
      {
        q: 'Preciso cadastrar cartão para testar o plano Free?',
        a: 'Não. O plano Free permite até 30 tutores, 3 pets por tutor, 1 veterinário e 60 agendamentos por mês sem cartão.',
      },
      {
        q: 'O que acontece se eu fizer downgrade de plano?',
        a: 'Nenhum dado é apagado. Seus registros permanecem disponíveis para consulta; apenas novos cadastros acima da cota do novo plano ficam pausados até adequação ou novo upgrade.',
      },
      {
        q: 'Qual meio de pagamento é utilizado?',
        a: 'As assinaturas mensais são processadas em reais (BRL) via Mercado Pago, diretamente na aba "Meu Plano" do painel.',
      },
    ],
  },
  {
    id: 'seguranca',
    icon: LockKey,
    title: 'Segurança e privacidade',
    items: [
      {
        q: 'Como o acesso da minha clínica é protegido?',
        a: 'O login utiliza autenticação JWT com verificação de e-mail, controle de papéis (RBAC), rate limiting distribuído e revogação persistida de sessão no logout.',
      },
      {
        q: 'Existe registro de quem alterou um agendamento?',
        a: 'Sim. A VetCare mantém uma trilha de auditoria das operações realizadas no painel, disponível para perfis administradores.',
      },
      {
        q: 'Posso excluir minha conta quando desejar?',
        a: 'Sim. Pelo menu de perfil dentro do painel você pode solicitar a exclusão definitiva da conta mediante confirmação da senha atual.',
      },
    ],
  },
] as const;

export default function FaqPage() {
  const allFaqs: Array<{ q: string; a: string }> = FAQ_CATEGORIES.flatMap((c) => [...c.items]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Dúvidas', path: '/duvidas' },
      ]),
      {
        '@type': 'FAQPage',
        mainEntity: allFaqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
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

      <main id="main-content" className="py-[var(--vc-web-section-y-compact)]">
        <div className="vc-web-container max-w-5xl">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-content-primary">Dúvidas</li>
            </ol>
          </nav>

          <div className="max-w-2xl">
            <span className="vc-pop-in inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-subtle px-4 py-2 text-sm font-bold tracking-wider text-brand-text">
              <Question size={18} weight="duotone" />
              Respostas para sua clínica
            </span>
            <h1 className="vc-web-page-title mt-5">
              Tire suas dúvidas. Escolha com confiança.
            </h1>
            <p className="mt-5 text-lg leading-8 text-content-secondary sm:text-xl">
              Reunimos as respostas mais diretas sobre funcionamento, planos, cobrança e segurança
              da plataforma VetCare.
            </p>
          </div>

          <div className="mt-14 space-y-12">
            {FAQ_CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <section key={category.id} id={category.id}>
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-subtle text-brand-text">
                      <Icon size={22} weight="duotone" />
                    </span>
                    <h2 className="font-display text-2xl font-bold text-content-strong sm:text-3xl">
                      {category.title}
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {category.items.map((item, idx) => (
                      <Reveal key={item.q} delay={idx * 45}>
                        <details className="group rounded-2xl border border-line bg-surface p-6 shadow-card transition hover:border-brand-border open:border-brand-border sm:p-7">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold leading-snug text-content-strong sm:text-lg">
                            <span>{item.q}</span>
                            <span
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-lg text-content-secondary transition-transform duration-200 group-open:rotate-45 group-open:bg-brand-subtle group-open:text-brand-text"
                            >
                              +
                            </span>
                          </summary>
                          <p className="vc-faq-body mt-4 text-base leading-7 text-content-secondary">
                            {item.a}
                          </p>
                        </details>
                      </Reveal>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          <div className="mt-16 rounded-3xl bg-gradient-to-br from-[#0F7A49] to-[#0B5031] p-8 text-white sm:p-10">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Não encontrou o que procurava?
            </h2>
            <p className="mt-3 text-base leading-7 text-emerald-100 sm:text-lg">
              Envie uma mensagem pelo formulário de demonstração ou crie sua conta gratuita para
              explorar a plataforma.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <RippleAction
                href="/#contato"
                className="inline-flex h-14 items-center gap-2 rounded-xl bg-white px-6 text-base font-bold text-[#0C643C] hover:bg-emerald-50"
              >
                Solicitar demonstração
                <ArrowRight size={15} weight="bold" className="vc-arrow-icon" />
              </RippleAction>
              <RippleAction
                href="/planos"
                useNextLink
                className="inline-flex h-14 items-center rounded-xl border border-white/30 bg-white/10 px-6 text-base font-semibold text-white hover:bg-white/20"
              >
                Comparar planos
              </RippleAction>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
