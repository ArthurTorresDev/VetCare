import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '../../components/website/SiteHeader';
import { SiteFooter } from '../../components/website/SiteFooter';
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  publicSiteUrl,
  serializeJsonLd,
} from '../../lib/seo';

export const metadata: Metadata = {
  title: 'Termos de Uso e Serviço',
  description:
    'Condições gerais de acesso e uso da plataforma VetCare, responsabilidades das clínicas, planos e regras de cancelamento.',
  alternates: { canonical: publicSiteUrl('/termos') },
};

export default function TermosPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(),
      buildBreadcrumbSchema([
        { name: 'Início', path: '/' },
        { name: 'Termos de Uso', path: '/termos' },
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
        <div className="vc-web-container max-w-4xl">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-content-muted">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="hover:text-brand-text">Início</Link></li>
              <li aria-hidden="true">/</li>
              <li className="font-semibold text-content-primary">Termos de Uso</li>
            </ol>
          </nav>

          <h1 className="vc-web-page-title">Termos de Uso e Serviço</h1>
          <p className="mt-4 text-sm text-content-muted">
            Minuta base alinhada às funcionalidades atuais da VetCare. Recomenda-se validação
            jurídica formal para inclusão de dados empresariais, foro e condições comerciais
            definitivas.
          </p>

          <div className="mt-10 space-y-8 text-base leading-7 text-content-secondary">
            <section aria-labelledby="termos-objeto">
              <h2 id="termos-objeto" className="font-display text-xl font-bold text-content-strong">
                1. Objeto
              </h2>
              <p className="mt-3">
                A VetCare oferece uma plataforma SaaS voltada à organização operacional de clínicas
                veterinárias, contemplando agendamento, cadastro de tutores e pets, catálogo de
                serviços, equipe clínica, auditoria e exportação de relatórios conforme o plano
                contratado.
              </p>
            </section>

            <section aria-labelledby="termos-conta">
              <h2 id="termos-conta" className="font-display text-xl font-bold text-content-strong">
                2. Conta e responsabilidade de acesso
              </h2>
              <p className="mt-3">
                Cada usuário deve utilizar credenciais individuais e manter sua senha em sigilo. O
                administrador da clínica é responsável por gerenciar os perfis de acesso da própria
                equipe e por assegurar a veracidade dos dados inseridos na plataforma.
              </p>
            </section>

            <section aria-labelledby="termos-planos">
              <h2 id="termos-planos" className="font-display text-xl font-bold text-content-strong">
                3. Planos, limites e cobrança
              </h2>
              <p className="mt-3">
                Os planos Free, Básico, Plus e Premium possuem limites específicos de tutores,
                pets, agendamentos mensais, profissionais e recursos de exportação, descritos na
                página de <Link href="/planos" className="font-semibold text-brand-text hover:underline">Planos</Link>.
                Assinaturas pagas são processadas por meio do Mercado Pago.
              </p>
            </section>

            <section aria-labelledby="termos-cancelamento">
              <h2 id="termos-cancelamento" className="font-display text-xl font-bold text-content-strong">
                4. Cancelamento e exclusão de conta
              </h2>
              <p className="mt-3">
                O usuário pode encerrar a assinatura ou solicitar exclusão da própria conta a
                qualquer momento. A exclusão da conta pessoal está disponível diretamente no painel
                autenticado (exigindo confirmação e senha atual). Para clínicas com assinatura paga,
                eventuais prazos de estorno e direito de arrependimento devem seguir o Código de
                Defesa do Consumidor e as condições do provedor de pagamento.
              </p>
            </section>

            <section aria-labelledby="termos-uso-aceitavel">
              <h2 id="termos-uso-aceitavel" className="font-display text-xl font-bold text-content-strong">
                5. Uso aceitável
              </h2>
              <p className="mt-3">
                É vedado tentar contornar controles de autenticação, autorização ou limitação de
                requisições, explorar vulnerabilidades, inserir conteúdo malicioso ou utilizar a
                plataforma para finalidades ilícitas.
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6 text-sm">
            <Link href="/privacidade" className="font-semibold text-brand-text hover:underline">
              Política de Privacidade
            </Link>
            <span aria-hidden="true" className="text-content-muted">•</span>
            <Link href="/cookies" className="font-semibold text-brand-text hover:underline">
              Política de Cookies
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
